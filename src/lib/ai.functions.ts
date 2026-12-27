import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  analyzeEventReadinessLocally,
  createAutomationRuleSchema,
  runAiAssistantSchema,
} from "@/modules/ai/schemas";
import { computeBudgetTotals } from "@/modules/finance/schemas";

export const getAiAndAutomationsOverview = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .validator(z.object({ organizationId: z.string().uuid() }))
  .handler(async ({ context, data }) => {
    const [rulesRes, logsRes, eventsRes, canManageRes] = await Promise.all([
      context.supabase
        .from("automation_rules")
        .select("*, events(title)")
        .eq("organization_id", data.organizationId)
        .order("created_at", { ascending: false }),
      context.supabase
        .from("ai_usage_logs")
        .select("id, provider, action_type, status, tokens_used, consent_confirmed, created_at")
        .eq("organization_id", data.organizationId)
        .order("created_at", { ascending: false })
        .limit(50),
      context.supabase
        .from("events")
        .select("id, title")
        .eq("organization_id", data.organizationId)
        .order("title"),
      context.supabase.rpc("has_org_permission", {
        org: data.organizationId,
        perm_code: "events.update",
      }),
    ]);

    if (rulesRes.error || logsRes.error) {
      throw new Error("Não foi possível carregar IA e Automações.");
    }

    const externalProviderConfigured = Boolean(
      process.env["LOVABLE_API_KEY"] ||
      process.env["GEMINI_API_KEY"] ||
      process.env["OPENAI_API_KEY"],
    );

    return {
      rules: rulesRes.data ?? [],
      logs: logsRes.data ?? [],
      events: eventsRes.data ?? [],
      canManage: Boolean(canManageRes.data),
      externalProviderConfigured,
    };
  });

export const runEventAiAnalysis = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(runAiAssistantSchema)
  .handler(async ({ context, data }) => {
    const [eventRes, tasksRes, budgetsRes, deliverablesRes] = await Promise.all([
      context.supabase
        .from("events")
        .select("id, title")
        .eq("id", data.eventId)
        .eq("organization_id", data.organizationId)
        .single(),
      context.supabase.from("event_tasks").select("status, due_at").eq("event_id", data.eventId),
      context.supabase
        .from("budgets")
        .select("tax_rate_bps, budget_items(*)")
        .eq("event_id", data.eventId),
      context.supabase
        .from("sponsorship_deliverables")
        .select("status")
        .eq("organization_id", data.organizationId),
    ]);

    if (eventRes.error || !eventRes.data) {
      throw new Error("Evento não encontrado.");
    }

    const tasks = tasksRes.data ?? [];
    const openTasks = tasks.filter((t) => !["done", "cancelled"].includes(t.status)).length;
    const overdueTasks = tasks.filter(
      (t) =>
        t.due_at &&
        new Date(t.due_at).getTime() < Date.now() &&
        !["done", "cancelled"].includes(t.status),
    ).length;

    const budgets = budgetsRes.data ?? [];
    let plannedBudgetCents = 0;
    let actualBudgetCents = 0;
    for (const b of budgets) {
      const totals = computeBudgetTotals(b.budget_items ?? [], b.tax_rate_bps);
      plannedBudgetCents += totals.plannedTotalCents;
      actualBudgetCents += totals.actualTotalCents;
    }

    const pendingDeliverables = (deliverablesRes.data ?? []).filter((d) =>
      ["pending", "in_progress"].includes(d.status),
    ).length;

    const deterministic = analyzeEventReadinessLocally({
      eventTitle: eventRes.data.title,
      openTasks,
      overdueTasks,
      plannedBudgetCents,
      actualBudgetCents,
      pendingDeliverables,
    });

    const hasExternalKey = Boolean(
      process.env["LOVABLE_API_KEY"] ||
      process.env["GEMINI_API_KEY"] ||
      process.env["OPENAI_API_KEY"],
    );

    const provider = process.env["LOVABLE_API_KEY"]
      ? "lovable_gateway"
      : process.env["GEMINI_API_KEY"]
        ? "gemini"
        : process.env["OPENAI_API_KEY"]
          ? "openai"
          : "lovable_gateway";

    await context.supabase.from("ai_usage_logs").insert({
      organization_id: data.organizationId,
      user_id: context.userId,
      provider,
      action_type: data.actionType,
      status: hasExternalKey ? "completed" : "pending_credentials",
      tokens_used: 0,
      consent_confirmed: data.consentConfirmed,
      approved_by_human: false,
    });

    return {
      ...deterministic,
      externalProviderConfigured: hasExternalKey,
    };
  });

export const createAutomationRule = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(createAutomationRuleSchema)
  .handler(async ({ context, data }) => {
    const payload: {
      organization_id: string;
      name: string;
      trigger_type: string;
      threshold_value: number;
      created_by: string;
      event_id?: string;
    } = {
      organization_id: data.organizationId,
      name: data.name,
      trigger_type: data.triggerType,
      threshold_value: data.thresholdValue,
      created_by: context.userId,
    };
    if (data.eventId) payload.event_id = data.eventId;

    const { data: created, error } = await context.supabase
      .from("automation_rules")
      .insert(payload)
      .select("id")
      .single();
    if (error || !created) throw new Error("Não foi possível criar a regra de automação.");
    return { id: created.id };
  });

export const toggleAutomationRule = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(z.object({ id: z.string().uuid(), active: z.boolean() }))
  .handler(async ({ context, data }) => {
    const { error } = await context.supabase
      .from("automation_rules")
      .update({ active: data.active })
      .eq("id", data.id);
    if (error) throw new Error("Não foi possível atualizar a automação.");
    return { ok: true };
  });
