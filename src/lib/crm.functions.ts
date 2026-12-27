import { createClient } from "@supabase/supabase-js";
import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import type { Database } from "@/integrations/supabase/types";
import { crmLeadSchema } from "@/modules/identity/rbac";

const ipRateLimit = new Map<string, { count: number; resetAt: number }>();
const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;
const RATE_LIMIT_MAX_REQUESTS = 5;

function checkIpRateLimit(ip: string) {
  const now = Date.now();
  const entry = ipRateLimit.get(ip);
  if (!entry || entry.resetAt <= now) {
    ipRateLimit.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return;
  }
  if (entry.count >= RATE_LIMIT_MAX_REQUESTS) {
    throw new Error("Muitas solicitações em pouco tempo. Aguarde alguns minutos.");
  }
  entry.count += 1;
}

export const submitCrmLead = createServerFn({ method: "POST" })
  .validator(crmLeadSchema)
  .handler(async ({ data }) => {
    const request = getRequest();
    const forwarded = request?.headers.get("x-forwarded-for");
    const ip = forwarded?.split(",")[0]?.trim() || "unknown";
    checkIpRateLimit(ip);

    const supabaseUrl = process.env["SUPABASE_URL"] ?? process.env["VITE_SUPABASE_URL"];
    const supabaseKey =
      process.env["SUPABASE_PUBLISHABLE_KEY"] ?? process.env["VITE_SUPABASE_PUBLISHABLE_KEY"];

    if (!supabaseUrl || !supabaseKey) {
      throw new Error("Configuração do servidor indisponível para registrar a solicitação.");
    }

    const client = createClient<Database>(supabaseUrl, supabaseKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const { data: leadId, error } = await client.rpc("submit_crm_lead", {
      p_name: data.name,
      p_email: data.email,
      p_need: data.need,
      p_privacy_notice_version: data.privacyNoticeVersion,
      ...(data.phone ? { p_phone: data.phone } : {}),
      ...(data.company ? { p_company: data.company } : {}),
      ...(data.eventType ? { p_event_type: data.eventType } : {}),
      ...(data.estimatedParticipants !== undefined
        ? { p_estimated_participants: data.estimatedParticipants }
        : {}),
      p_source: "website-contato",
    });

    if (error || !leadId) {
      if (error?.message?.includes("rate_limited")) {
        throw new Error("Já recebemos uma solicitação recente para este e-mail.");
      }
      throw new Error("Não foi possível registrar sua solicitação. Tente novamente.");
    }

    return { id: leadId };
  });
