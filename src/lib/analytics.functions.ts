import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  aggregateBudgetByCategory,
  aggregateCashflowByDate,
  computeEventBreakEven,
} from "@/modules/analytics/metrics";
import { computeBudgetTotals } from "@/modules/finance/schemas";

export const getOrganization360Overview = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .validator(z.object({ organizationId: z.string().uuid() }))
  .handler(async ({ context, data }) => {
    const [
      subRes,
      eventsRes,
      tasksRes,
      budgetsRes,
      txRes,
      ticketTypesRes,
      deliverablesRes,
      engagementsRes,
    ] = await Promise.all([
      context.supabase
        .from("subscriptions")
        .select("id, status, plans(code, name, tagline)")
        .eq("organization_id", data.organizationId)
        .in("status", ["active", "trialing"])
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle(),
      context.supabase
        .from("events")
        .select("id, title, status, starts_at")
        .eq("organization_id", data.organizationId),
      context.supabase
        .from("event_tasks")
        .select("id, status, priority, due_at")
        .eq("organization_id", data.organizationId),
      context.supabase
        .from("budgets")
        .select("id, event_id, tax_rate_bps, budget_items(*)")
        .eq("organization_id", data.organizationId),
      context.supabase
        .from("financial_transactions")
        .select("due_date, direction, amount_cents, status")
        .eq("organization_id", data.organizationId),
      context.supabase
        .from("ticket_types")
        .select("event_id, price_cents, quantity_total, quantity_sold")
        .eq("organization_id", data.organizationId),
      context.supabase
        .from("sponsorship_deliverables")
        .select("id, status")
        .eq("organization_id", data.organizationId),
      context.supabase
        .from("event_supplier_engagements")
        .select("id, status")
        .eq("organization_id", data.organizationId),
    ]);

    const events = eventsRes.data ?? [];
    const budgets = budgetsRes.data ?? [];
    const allBudgetItems = budgets.flatMap((b) => b.budget_items ?? []);
    const ticketTypes = ticketTypesRes.data ?? [];
    const tasks = tasksRes.data ?? [];
    const deliverables = deliverablesRes.data ?? [];
    const engagements = engagementsRes.data ?? [];

    const breakEvenByEvent = events.map((ev) => {
      const evBudgets = budgets.filter((b) => b.event_id === ev.id);
      const plannedBudgetCents = evBudgets.reduce(
        (sum, b) =>
          sum + computeBudgetTotals(b.budget_items ?? [], b.tax_rate_bps).plannedTotalCents,
        0,
      );
      const evTickets = ticketTypes.filter((t) => t.event_id === ev.id);
      return {
        eventId: ev.id,
        eventTitle: ev.title,
        status: ev.status,
        ...computeEventBreakEven(plannedBudgetCents, evTickets),
      };
    });

    const overdueTasks = tasks.filter(
      (t) =>
        t.due_at &&
        new Date(t.due_at).getTime() < Date.now() &&
        !["done", "cancelled"].includes(t.status),
    ).length;

    return {
      subscription: subRes.data
        ? {
            status: subRes.data.status,
            planCode: subRes.data.plans?.code ?? "free",
            planName: subRes.data.plans?.name ?? "FREE",
          }
        : null,
      health: {
        totalEvents: events.length,
        overdueTasks,
        pendingDeliverables: deliverables.filter((d) =>
          ["pending", "in_progress"].includes(d.status),
        ).length,
        activeEngagements: engagements.filter((e) =>
          ["requested", "quoted", "approved", "contracted", "in_delivery"].includes(e.status),
        ).length,
      },
      budgetChart: aggregateBudgetByCategory(allBudgetItems),
      cashflowChart: aggregateCashflowByDate(txRes.data ?? []),
      breakEvenByEvent,
    };
  });
