import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { aggregateCommandCenterOverview } from "@/modules/analytics/command-center";

export const getCommandCenterOverview = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .validator(z.object({ organizationId: z.string().uuid() }))
  .handler(async ({ context, data }) => {
    const [
      eventsRes,
      tasksRes,
      suppliersRes,
      deliverablesRes,
      ticketTypesRes,
      ordersRes,
      txRes,
      budgetItemsRes,
    ] = await Promise.all([
      context.supabase
        .from("events")
        .select("id, title, status, starts_at")
        .eq("organization_id", data.organizationId)
        .order("starts_at", { ascending: true, nullsFirst: false })
        .limit(50),
      context.supabase
        .from("event_tasks")
        .select("event_id, status, due_at")
        .eq("organization_id", data.organizationId),
      context.supabase
        .from("event_supplier_engagements")
        .select("event_id, status")
        .eq("organization_id", data.organizationId),
      context.supabase
        .from("sponsorship_deliverables")
        .select("status, sponsorship_contracts!inner(event_id)")
        .eq("organization_id", data.organizationId),
      context.supabase
        .from("ticket_types")
        .select("event_id, quantity_sold, quantity_total")
        .eq("organization_id", data.organizationId),
      context.supabase
        .from("ticket_orders")
        .select("event_id, total_cents, status")
        .eq("organization_id", data.organizationId)
        .eq("status", "paid"),
      context.supabase
        .from("financial_transactions")
        .select("event_id, amount_cents, status, direction")
        .eq("organization_id", data.organizationId),
      context.supabase
        .from("budget_items")
        .select("quantity, unit_cost_cents, budgets!inner(event_id)")
        .eq("organization_id", data.organizationId),
    ]);

    if (eventsRes.error) {
      throw new Error("Não foi possível carregar os dados do Command Center.");
    }

    const normalizedDeliverables = (deliverablesRes.data ?? []).map((d) => ({
      event_id:
        (d.sponsorship_contracts as unknown as { event_id: string | null } | null)?.event_id ??
        null,
      status: d.status,
    }));

    const normalizedBudgetItems = (budgetItemsRes.data ?? []).map((b) => ({
      event_id: (b.budgets as unknown as { event_id: string | null } | null)?.event_id ?? null,
      quantity: b.quantity,
      unit_cost_cents: b.unit_cost_cents,
    }));

    return aggregateCommandCenterOverview({
      events: eventsRes.data ?? [],
      tasks: tasksRes.data ?? [],
      suppliers: suppliersRes.data ?? [],
      deliverables: normalizedDeliverables,
      ticketTypes: ticketTypesRes.data ?? [],
      orders: ordersRes.data ?? [],
      transactions: txRes.data ?? [],
      budgetItems: normalizedBudgetItems,
    });
  });
