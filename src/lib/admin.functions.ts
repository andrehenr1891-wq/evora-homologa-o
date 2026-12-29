import type { SupabaseClient } from "@supabase/supabase-js";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Database } from "@/integrations/supabase/types";
import { aggregatePlatformAnalytics } from "@/modules/analytics/metrics";
import {
  SUBSCRIPTION_STATUSES,
  createSubscriptionSchema,
  upsertPlanSchema,
} from "@/modules/plans/schemas";

export const GATEWAY_PROVIDERS = ["asaas", "mercadopago", "stripe"] as const;
export const GATEWAY_ENVIRONMENTS = ["sandbox", "production"] as const;

const upsertGatewaySchema = z.object({
  provider: z.enum(GATEWAY_PROVIDERS),
  environment: z.enum(GATEWAY_ENVIRONMENTS),
  active: z.boolean(),
  defaultFeeBps: z.number().int().min(0).max(3000),
  splitEnabled: z.boolean(),
  webhookEndpoint: z.string().trim().max(500).optional(),
  notes: z.string().trim().max(500).optional(),
});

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
          canManageOrganizations: false,
          canManageCommercial: false,
          canManageSettings: false,
          canViewUsers: false,
          canViewDashboard: false,
        },
      };
    }

    const [
      canViewLeads,
      canManageLeads,
      canManagePrivacy,
      canViewAudit,
      canViewOrganizations,
      canManageOrganizations,
      canManageCommercial,
      canManageSettings,
      canViewUsers,
      canViewDashboard,
    ] = await Promise.all([
      checkPlatformPermission(context.supabase, "crm.leads.view"),
      checkPlatformPermission(context.supabase, "crm.leads.manage"),
      checkPlatformPermission(context.supabase, "platform.privacy.manage"),
      checkPlatformPermission(context.supabase, "platform.audit.view"),
      checkPlatformPermission(context.supabase, "platform.organizations.view"),
      checkPlatformPermission(context.supabase, "platform.organizations.manage"),
      checkPlatformPermission(context.supabase, "platform.commercial.manage"),
      checkPlatformPermission(context.supabase, "platform.settings.manage"),
      checkPlatformPermission(context.supabase, "platform.users.view"),
      checkPlatformPermission(context.supabase, "platform.dashboard.view"),
    ]);

    return {
      isPlatformAdmin: true,
      permissions: {
        canViewLeads,
        canManageLeads,
        canManagePrivacy,
        canViewAudit,
        canViewOrganizations,
        canManageOrganizations,
        canManageCommercial,
        canManageSettings,
        canViewUsers,
        canViewDashboard,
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

export const listAdminServiceRequests = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("service_requests")
      .select("*, organizations(name), service_catalog(name)")
      .order("created_at", { ascending: false })
      .limit(100);
    if (error) throw new Error("Não foi possível carregar as solicitações de produção.");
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
      .select("id, name, active, created_at")
      .order("created_at", { ascending: false })
      .limit(100);
    if (error) throw new Error("Não foi possível carregar as organizações.");
    return data ?? [];
  });

export const toggleOrganizationActive = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(z.object({ id: z.string().uuid(), active: z.boolean() }))
  .handler(async ({ context, data }) => {
    const { error } = await context.supabase
      .from("organizations")
      .update({ active: data.active })
      .eq("id", data.id);
    if (error) throw new Error("Não foi possível alterar o status da organização.");
    return { ok: true };
  });

export const getAdminAnalyticsAndGateways = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const [subsRes, leadsRes, eventsRes, txRes, gatewaysRes, usersRes] = await Promise.all([
      context.supabase
        .from("subscriptions")
        .select("status, plans(name, price_cents, billing_interval)"),
      context.supabase.from("crm_leads").select("status"),
      context.supabase.from("events").select("status"),
      context.supabase
        .from("financial_transactions")
        .select("revenue_bucket, amount_cents, status"),
      context.supabase.from("payment_gateway_configs").select("*").order("provider"),
      context.supabase
        .from("profiles")
        .select("id, display_name, company_name, phone, terms_accepted_at, created_at")
        .order("created_at", { ascending: false })
        .limit(100),
    ]);

    const analytics = aggregatePlatformAnalytics({
      subscriptions: subsRes.data ?? [],
      leads: leadsRes.data ?? [],
      events: eventsRes.data ?? [],
      transactions: txRes.data ?? [],
    });

    const credentialStatus: Record<string, boolean> = {
      asaas: Boolean(process.env["ASAAS_API_KEY"]),
      mercadopago: Boolean(process.env["MERCADOPAGO_ACCESS_TOKEN"]),
      stripe: Boolean(process.env["STRIPE_SECRET_KEY"]),
    };

    return {
      analytics,
      gateways: (gatewaysRes.data ?? []).map((g) => ({
        ...g,
        serverCredentialConfigured: Boolean(credentialStatus[g.provider]),
      })),
      users: usersRes.data ?? [],
    };
  });

export const upsertPaymentGatewayConfig = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(upsertGatewaySchema)
  .handler(async ({ context, data }) => {
    const { error } = await context.supabase.from("payment_gateway_configs").upsert(
      {
        provider: data.provider,
        environment: data.environment,
        active: data.active,
        default_fee_bps: data.defaultFeeBps,
        split_enabled: data.splitEnabled,
        webhook_endpoint: data.webhookEndpoint ?? null,
        notes: data.notes ?? null,
        updated_by: context.userId,
      },
      { onConflict: "provider,environment" },
    );
    if (error) throw new Error("Não foi possível salvar a configuração do gateway.");
    return { ok: true };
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

export const listAdminPlans = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("plans")
      .select("*")
      .order("sort_order", { ascending: true });
    if (error) throw new Error("Não foi possível carregar os planos.");
    return data ?? [];
  });

export const upsertAdminPlan = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(upsertPlanSchema)
  .handler(async ({ context, data }) => {
    const payload = {
      code: data.code,
      name: data.name,
      tagline: data.tagline,
      description: data.description ?? null,
      price_cents: data.isCustomPrice ? null : data.priceCents,
      billing_interval: data.billingInterval,
      is_custom_price: data.isCustomPrice,
      highlighted: data.highlighted,
      sort_order: data.sortOrder,
      active: data.active,
      features: data.features,
    };

    if (data.id) {
      const { error } = await context.supabase.from("plans").update(payload).eq("id", data.id);
      if (error) throw new Error("Não foi possível atualizar o plano.");
      return { id: data.id };
    }

    const { data: created, error } = await context.supabase
      .from("plans")
      .insert(payload)
      .select("id")
      .single();
    if (error || !created) throw new Error("Não foi possível criar o plano.");
    return { id: created.id };
  });

export const deleteAdminPlan = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(z.object({ id: z.string().uuid() }))
  .handler(async ({ context, data }) => {
    const { error } = await context.supabase.from("plans").delete().eq("id", data.id);
    if (error) {
      throw new Error(
        "Não foi possível excluir o plano (verifique se há assinantes vinculados a ele).",
      );
    }
    return { ok: true };
  });

export const listAdminSubscriptions = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("subscriptions")
      .select("*, organizations(name), plans(name, code)")
      .order("created_at", { ascending: false })
      .limit(100);
    if (error) throw new Error("Não foi possível carregar os assinantes.");
    return data ?? [];
  });

export const createAdminSubscription = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(createSubscriptionSchema)
  .handler(async ({ context, data }) => {
    const payload: {
      organization_id: string;
      plan_id: string;
      status: string;
      created_by: string;
      subscriber_user_id?: string;
      notes?: string;
    } = {
      organization_id: data.organizationId,
      plan_id: data.planId,
      status: data.status,
      created_by: context.userId,
    };
    if (data.subscriberUserId) payload.subscriber_user_id = data.subscriberUserId;
    if (data.notes) payload.notes = data.notes;

    const { data: created, error } = await context.supabase
      .from("subscriptions")
      .insert(payload)
      .select("id")
      .single();
    if (error || !created) throw new Error("Não foi possível criar o assinante.");
    return { id: created.id };
  });

export const updateAdminSubscriptionStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(z.object({ id: z.string().uuid(), status: z.enum(SUBSCRIPTION_STATUSES) }))
  .handler(async ({ context, data }) => {
    const { error } = await context.supabase
      .from("subscriptions")
      .update({ status: data.status })
      .eq("id", data.id);
    if (error) throw new Error("Não foi possível atualizar o status do assinante.");
    return { ok: true };
  });

export const deleteAdminSubscription = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(z.object({ id: z.string().uuid() }))
  .handler(async ({ context, data }) => {
    const { error } = await context.supabase.from("subscriptions").delete().eq("id", data.id);
    if (error) throw new Error("Não foi possível excluir o assinante.");
    return { ok: true };
  });

export const deleteAdminUserAccount = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(z.object({ userId: z.string().uuid() }))
  .handler(async ({ context, data }) => {
    const { error } = await context.supabase.rpc("admin_delete_user_account", {
      p_target_user_id: data.userId,
    });
    if (error) throw new Error(error.message || "Não foi possível excluir o login.");
    return { ok: true };
  });
