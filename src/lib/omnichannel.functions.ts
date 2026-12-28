import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  computeElapsedSalesDays,
  computePredictiveForecast,
  omnichannelDispatchSchema,
  omnichannelTemplateSchema,
  predictiveForecastInputSchema,
  renderOmnichannelTemplate,
} from "@/modules/omnichannel/schemas";

export const getOmnichannelOverview = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .validator(z.object({ organizationId: z.string().uuid() }))
  .handler(async ({ context, data }) => {
    const [templatesRes, dispatchesRes, snapshotsRes, eventsRes] = await Promise.all([
      context.supabase
        .from("omnichannel_templates")
        .select("*")
        .eq("organization_id", data.organizationId)
        .order("created_at", { ascending: false })
        .limit(50),
      context.supabase
        .from("omnichannel_dispatches")
        .select("*")
        .eq("organization_id", data.organizationId)
        .order("created_at", { ascending: false })
        .limit(50),
      context.supabase
        .from("predictive_bi_snapshots")
        .select("*")
        .eq("organization_id", data.organizationId)
        .order("created_at", { ascending: false })
        .limit(20),
      context.supabase
        .from("events")
        .select("id, title")
        .eq("organization_id", data.organizationId)
        .order("created_at", { ascending: false })
        .limit(30),
    ]);

    if (templatesRes.error || dispatchesRes.error || snapshotsRes.error) {
      throw new Error("Não foi possível carregar os dados de Omnichannel e BI Preditivo.");
    }

    return {
      templates: templatesRes.data ?? [],
      dispatches: dispatchesRes.data ?? [],
      snapshots: snapshotsRes.data ?? [],
      events: eventsRes.data ?? [],
      providersConfigured: {
        whatsapp: Boolean(process.env["WHATSAPP_API_TOKEN"]),
        email: Boolean(process.env["RESEND_API_KEY"] ?? process.env["SMTP_HOST"]),
      },
    };
  });

export const createOmnichannelTemplate = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(omnichannelTemplateSchema)
  .handler(async ({ context, data }) => {
    const { data: row, error } = await context.supabase
      .from("omnichannel_templates")
      .insert({
        organization_id: data.organizationId,
        channel: data.channel,
        trigger_event: data.triggerEvent,
        template_name: data.templateName,
        subject: data.subject ?? null,
        body_template: data.bodyTemplate,
        active: data.active,
        created_by: context.userId,
      })
      .select("*")
      .single();

    if (error || !row) {
      throw new Error(error?.message ?? "Erro ao criar template Omnichannel.");
    }
    return row;
  });

export const dispatchOmnichannelMessage = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(omnichannelDispatchSchema)
  .handler(async ({ context, data }) => {
    const renderedPreview = renderOmnichannelTemplate(data.bodyTemplate, data.variables ?? {});
    const hasProvider =
      (data.channel === "whatsapp" && Boolean(process.env["WHATSAPP_API_TOKEN"])) ||
      (data.channel === "email" &&
        Boolean(process.env["RESEND_API_KEY"] ?? process.env["SMTP_HOST"]));

    const status = hasProvider ? "queued" : "provider_unconfigured";
    const errorMessage = hasProvider
      ? null
      : `Provedor de ${data.channel} não configurado nas variáveis do servidor.`;

    const { data: row, error } = await context.supabase
      .from("omnichannel_dispatches")
      .insert({
        organization_id: data.organizationId,
        event_id: data.eventId ?? null,
        template_id: data.templateId ?? null,
        channel: data.channel,
        recipient_contact: data.recipientContact,
        rendered_preview: renderedPreview,
        status,
        error_message: errorMessage,
        created_by: context.userId,
      })
      .select("*")
      .single();

    if (error || !row) {
      throw new Error(error?.message ?? "Erro ao registrar disparo Omnichannel.");
    }
    return row;
  });

export const generatePredictiveSnapshot = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(predictiveForecastInputSchema)
  .handler(async ({ context, data }) => {
    const [ticketTypesRes, ordersRes, budgetsRes] = await Promise.all([
      data.eventId
        ? context.supabase
            .from("ticket_types")
            .select("quantity_total, quantity_sold, price_cents")
            .eq("organization_id", data.organizationId)
            .eq("event_id", data.eventId)
        : context.supabase
            .from("ticket_types")
            .select("quantity_total, quantity_sold, price_cents")
            .eq("organization_id", data.organizationId),
      data.eventId
        ? context.supabase
            .from("ticket_orders")
            .select("total_cents, status, created_at")
            .eq("organization_id", data.organizationId)
            .eq("event_id", data.eventId)
            .eq("status", "paid")
        : context.supabase
            .from("ticket_orders")
            .select("total_cents, status, created_at")
            .eq("organization_id", data.organizationId)
            .eq("status", "paid"),
      data.eventId
        ? context.supabase
            .from("budget_items")
            .select("quantity, unit_cost_cents, budgets!inner(event_id)")
            .eq("organization_id", data.organizationId)
            .eq("budgets.event_id", data.eventId)
        : context.supabase
            .from("budget_items")
            .select("quantity, unit_cost_cents")
            .eq("organization_id", data.organizationId),
    ]);

    const ticketTypes = ticketTypesRes.data ?? [];
    const orders = ordersRes.data ?? [];
    const budgetItems = budgetsRes.data ?? [];

    const totalCapacity = ticketTypes.reduce((acc, t) => acc + t.quantity_total, 0);
    const soldTickets = ticketTypes.reduce((acc, t) => acc + t.quantity_sold, 0);
    const avgPriceCents =
      ticketTypes.length > 0
        ? Math.round(ticketTypes.reduce((acc, t) => acc + t.price_cents, 0) / ticketTypes.length)
        : 0;
    const realizedRevenueCents = orders.reduce((acc, o) => acc + o.total_cents, 0);
    const plannedExpensesCents = budgetItems.reduce(
      (acc, item) => acc + item.quantity * item.unit_cost_cents,
      0,
    );

    const forecast = computePredictiveForecast({
      soldTickets,
      totalCapacity,
      averageTicketPriceCents: avgPriceCents,
      realizedRevenueCents,
      plannedExpensesCents,
      daysElapsed: computeElapsedSalesDays(orders.map((o) => o.created_at)),
      forecastHorizonDays: data.forecastHorizonDays,
    });

    const { data: row, error } = await context.supabase
      .from("predictive_bi_snapshots")
      .insert({
        organization_id: data.organizationId,
        event_id: data.eventId ?? null,
        forecast_horizon_days: data.forecastHorizonDays,
        projected_tickets: forecast.projectedTickets,
        projected_revenue_cents: forecast.projectedRevenueCents,
        break_even_gap_cents: forecast.breakEvenGapCents,
        margin_alert_level: forecast.marginAlertLevel,
        recommendation: forecast.recommendation,
        generated_by: context.userId,
      })
      .select("*")
      .single();

    if (error || !row) {
      throw new Error(error?.message ?? "Erro ao gerar projeção preditiva.");
    }
    return row;
  });
