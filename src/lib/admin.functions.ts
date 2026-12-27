import type { SupabaseClient } from "@supabase/supabase-js";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Database } from "@/integrations/supabase/types";

export const CRM_LEAD_STATUSES = [
  "new",
  "qualified",
  "meeting_scheduled",
  "proposal_sent",
  "negotiating",
  "won",
  "lost",
  "completed",
] as const;

export const PRIVACY_REQUEST_STATUSES = ["open", "in_review", "completed", "rejected"] as const;

const updateLeadStatusSchema = z.object({
  id: z.string().uuid("Lead inválido."),
  status: z.enum(CRM_LEAD_STATUSES),
});

const updatePrivacyRequestSchema = z.object({
  id: z.string().uuid("Solicitação inválida."),
  status: z.enum(PRIVACY_REQUEST_STATUSES),
  internalNotes: z.string().trim().max(2000).optional(),
});

async function checkPlatformPermission(
  supabase: SupabaseClient<Database>,
  permCode: string,
): Promise<boolean> {
  const { data, error } = await supabase.rpc("has_platform_permission", {
    perm_code: permCode,
  });
  if (error) return false;
  return Boolean(data);
}

export const getAdminDashboardContext = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: isPlatformAdmin, error } = await context.supabase.rpc("is_platform_admin");
    if (error || !isPlatformAdmin) {
      return {
        isPlatformAdmin: false,
        permissions: {
          canViewLeads: false,
          canManageLeads: false,
          canManagePrivacy: false,
          canViewAudit: false,
          canViewOrganizations: false,
        },
      };
    }

    const [canViewLeads, canManageLeads, canManagePrivacy, canViewAudit, canViewOrganizations] =
      await Promise.all([
        checkPlatformPermission(context.supabase, "crm.leads.view"),
        checkPlatformPermission(context.supabase, "crm.leads.manage"),
        checkPlatformPermission(context.supabase, "platform.privacy.manage"),
        checkPlatformPermission(context.supabase, "platform.audit.view"),
        checkPlatformPermission(context.supabase, "platform.organizations.view"),
      ]);

    return {
      isPlatformAdmin: true,
      permissions: {
        canViewLeads,
        canManageLeads,
        canManagePrivacy,
        canViewAudit,
        canViewOrganizations,
      },
    };
  });

export const listAdminCrmLeads = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("crm_leads")
      .select(
        "id, name, email, phone, company, event_type, estimated_participants, need, status, source, submitted_at",
      )
      .order("submitted_at", { ascending: false })
      .limit(100);
    if (error) throw new Error("Não foi possível carregar os leads do CRM.");
    return data ?? [];
  });

export const updateAdminCrmLeadStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(updateLeadStatusSchema)
  .handler(async ({ context, data }) => {
    const { error } = await context.supabase
      .from("crm_leads")
      .update({ status: data.status })
      .eq("id", data.id);
    if (error) throw new Error("Não foi possível atualizar o status do lead.");
    return { ok: true };
  });

export const listAdminPrivacyRequests = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("privacy_requests")
      .select("id, user_id, request_type, status, notes, internal_notes, requested_at, resolved_at")
      .order("requested_at", { ascending: false })
      .limit(100);
    if (error) throw new Error("Não foi possível carregar as solicitações LGPD.");
    return data ?? [];
  });

export const updateAdminPrivacyRequest = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(updatePrivacyRequestSchema)
  .handler(async ({ context, data }) => {
    const payload: { status: string; internal_notes?: string } = { status: data.status };
    if (data.internalNotes !== undefined) {
      payload.internal_notes = data.internalNotes;
    }
    const { error } = await context.supabase
      .from("privacy_requests")
      .update(payload)
      .eq("id", data.id);
    if (error) throw new Error("Não foi possível atualizar a solicitação LGPD.");
    return { ok: true };
  });

export const listAdminOrganizations = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("organizations")
      .select("id, name, created_at")
      .order("created_at", { ascending: false })
      .limit(100);
    if (error) throw new Error("Não foi possível carregar as organizações.");
    return data ?? [];
  });

export const listAdminAuditLogs = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("audit_logs")
      .select("id, action, actor_id, organization_id, target_type, target_id, occurred_at")
      .order("occurred_at", { ascending: false })
      .limit(100);
    if (error) throw new Error("Não foi possível carregar os logs de auditoria.");
    return data ?? [];
  });
