import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { evaluateBillingGracePeriod } from "@/modules/subscriptions/lifecycle";
import { requestPlanChangeSchema } from "@/modules/subscriptions/schemas";

export const getOrganizationSubscriptionOverview = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .validator(z.object({ organizationId: z.string().uuid() }))
  .handler(async ({ context, data }) => {
    const [subRes, plansRes, billingRes, eventsLimitRes, membersLimitRes] = await Promise.all([
      context.supabase
        .from("subscriptions")
        .select("*, plans(*)")
        .eq("organization_id", data.organizationId)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle(),
      context.supabase
        .from("plans")
        .select("*")
        .eq("active", true)
        .order("sort_order", { ascending: true }),
      context.supabase
        .from("billing_records")
        .select("*, plans(name)")
        .eq("organization_id", data.organizationId)
        .order("due_date", { ascending: false })
        .limit(50),
      context.supabase.rpc("check_organization_plan_limit", {
        p_org_id: data.organizationId,
        p_resource: "events",
      }),
      context.supabase.rpc("check_organization_plan_limit", {
        p_org_id: data.organizationId,
        p_resource: "members",
      }),
    ]);

    if (plansRes.error) throw new Error("Não foi possível carregar os planos e assinatura.");

    const billingRecords = billingRes.data ?? [];
    const graceStatus = evaluateBillingGracePeriod(billingRecords);

    return {
      subscription: subRes.data ?? null,
      plans: plansRes.data ?? [],
      billingRecords,
      graceStatus,
      limits: {
        events: eventsLimitRes.data as {
          plan_code: string;
          current_count: number;
          limit_value: number;
          allowed: boolean;
        } | null,
        members: membersLimitRes.data as {
          plan_code: string;
          current_count: number;
          limit_value: number;
          allowed: boolean;
        } | null,
      },
    };
  });

export const requestOrganizationPlanChange = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(requestPlanChangeSchema)
  .handler(async ({ context, data }) => {
    const { data: plan, error: planErr } = await context.supabase
      .from("plans")
      .select("id, name, code, price_cents, is_custom_price")
      .eq("id", data.targetPlanId)
      .eq("active", true)
      .single();

    if (planErr || !plan) throw new Error("Plano selecionado indisponível.");

    const { data: created, error } = await context.supabase
      .from("service_requests")
      .insert({
        organization_id: data.organizationId,
        title: `Solicitação de mudança para plano ${plan.name}`,
        brief: `Organização solicitou alteração/contratação do plano ${plan.name} (${plan.code}). Aguarda faturamento via gateway ou aprovação comercial.`,
        created_by: context.userId,
      })
      .select("id")
      .single();

    if (error || !created) {
      throw new Error("Não foi possível registrar a solicitação de mudança de plano.");
    }

    return {
      requestId: created.id,
      planName: plan.name,
      requiresGatewayOrCommercial: plan.is_custom_price || (plan.price_cents ?? 0) > 0,
    };
  });
