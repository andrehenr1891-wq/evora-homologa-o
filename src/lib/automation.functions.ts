import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Json } from "@/integrations/supabase/types";
import {
  buildAutomationJobIdempotencyKey,
  computeRetryBackoffSeconds,
  enqueueAutomationJobSchema,
  shouldDeadLetterJob,
} from "@/modules/automation/engine";

export const listAutomationJobs = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .validator(z.object({ organizationId: z.string().uuid() }))
  .handler(async ({ context, data }) => {
    const { data: jobs, error } = await context.supabase
      .from("automation_jobs")
      .select("*")
      .eq("organization_id", data.organizationId)
      .order("created_at", { ascending: false })
      .limit(50);

    if (error) throw new Error("Não foi possível listar os jobs de automação.");
    return jobs ?? [];
  });

export const enqueueAutomationJob = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(enqueueAutomationJobSchema)
  .handler(async ({ context, data }) => {
    const idempotencyKey = buildAutomationJobIdempotencyKey(data.triggerEvent, data.entityId);

    const { data: existing } = await context.supabase
      .from("automation_jobs")
      .select("*")
      .eq("organization_id", data.organizationId)
      .eq("idempotency_key", idempotencyKey)
      .maybeSingle();

    if (existing) {
      return { job: existing, deduplicated: true };
    }

    const { data: created, error } = await context.supabase
      .from("automation_jobs")
      .insert({
        organization_id: data.organizationId,
        rule_id: data.ruleId ?? null,
        trigger_event: data.triggerEvent,
        idempotency_key: idempotencyKey,
        payload: data.payload as NonNullable<Json>,
        max_attempts: data.maxAttempts,
        status: "pending",
      })
      .select("*")
      .single();

    if (error || !created) {
      throw new Error(error?.message ?? "Não foi possível enfileirar o job de automação.");
    }
    return { job: created, deduplicated: false };
  });

export const processPendingAutomationJobs = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(z.object({ organizationId: z.string().uuid() }))
  .handler(async ({ context, data }) => {
    const nowIso = new Date().toISOString();
    const { data: pending, error } = await context.supabase
      .from("automation_jobs")
      .select("*")
      .eq("organization_id", data.organizationId)
      .in("status", ["pending", "failed"])
      .lte("next_run_at", nowIso)
      .order("created_at", { ascending: true })
      .limit(20);

    if (error) throw new Error("Erro ao buscar fila de automação.");

    let completed = 0;
    let deadLettered = 0;

    for (const job of pending ?? []) {
      const nextAttempt = job.attempts + 1;
      try {
        await context.supabase
          .from("automation_jobs")
          .update({
            status: "completed",
            attempts: nextAttempt,
            completed_at: new Date().toISOString(),
          })
          .eq("id", job.id);
        completed += 1;
      } catch (err) {
        const isDead = shouldDeadLetterJob(nextAttempt, job.max_attempts);
        const backoffSec = computeRetryBackoffSeconds(nextAttempt);
        await context.supabase
          .from("automation_jobs")
          .update({
            status: isDead ? "dead_letter" : "failed",
            attempts: nextAttempt,
            last_error: err instanceof Error ? err.message : "Erro de processamento.",
            next_run_at: new Date(Date.now() + backoffSec * 1000).toISOString(),
          })
          .eq("id", job.id);
        if (isDead) deadLettered += 1;
      }
    }

    return { processed: (pending ?? []).length, completed, deadLettered };
  });

export const setCommunicationPreference = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(
    z.object({
      organizationId: z.string().uuid(),
      contactIdentifier: z.string().trim().min(3).max(160),
      channel: z.enum(["whatsapp", "email", "sms", "push"]),
      optedIn: z.boolean(),
    }),
  )
  .handler(async ({ context, data }) => {
    const { data: row, error } = await context.supabase
      .from("communication_preferences")
      .upsert(
        {
          organization_id: data.organizationId,
          contact_identifier: data.contactIdentifier.toLowerCase(),
          channel: data.channel,
          opted_in: data.optedIn,
        },
        { onConflict: "organization_id,contact_identifier,channel" },
      )
      .select("*")
      .single();

    if (error || !row) {
      throw new Error(error?.message ?? "Erro ao atualizar preferência de comunicação.");
    }
    return row;
  });
