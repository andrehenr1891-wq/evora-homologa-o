import { BUDGET_CATEGORY_LABELS, type BUDGET_CATEGORIES } from "@/modules/finance/schemas";

export function computeEventBreakEven(
  plannedBudgetCents: number,
  ticketTypes: ReadonlyArray<{
    price_cents: number;
    quantity_total: number;
    quantity_sold: number;
  }>,
) {
  const paidTypes = ticketTypes.filter((t) => t.price_cents > 0);
  const totalCapacity = paidTypes.reduce((acc, t) => acc + t.quantity_total, 0);
  const weightedSum = paidTypes.reduce((acc, t) => acc + t.price_cents * t.quantity_total, 0);
  const avgTicketCents =
    totalCapacity > 0
      ? Math.round(weightedSum / totalCapacity)
      : paidTypes.length > 0
        ? Math.round(paidTypes.reduce((acc, t) => acc + t.price_cents, 0) / paidTypes.length)
        : 0;

  const soldTickets = ticketTypes.reduce((acc, t) => acc + t.quantity_sold, 0);
  const breakEvenTickets =
    avgTicketCents > 0 && plannedBudgetCents > 0
      ? Math.ceil(plannedBudgetCents / avgTicketCents)
      : 0;
  const remainingTicketsToBreakEven = Math.max(0, breakEvenTickets - soldTickets);
  const coveragePercent =
    breakEvenTickets > 0
      ? Math.min(100, Math.round((soldTickets / breakEvenTickets) * 100))
      : plannedBudgetCents === 0
        ? 100
        : 0;

  return {
    plannedBudgetCents,
    avgTicketCents,
    breakEvenTickets,
    soldTickets,
    remainingTicketsToBreakEven,
    coveragePercent,
  };
}

export function aggregateBudgetByCategory(
  items: ReadonlyArray<{
    category: string;
    quantity: number;
    unit_cost_cents: number;
    actual_cost_cents: number;
  }>,
) {
  const map = new Map<string, { plannedCents: number; actualCents: number }>();

  for (const item of items) {
    const prev = map.get(item.category) ?? { plannedCents: 0, actualCents: 0 };
    prev.plannedCents += Math.round(item.quantity * item.unit_cost_cents);
    prev.actualCents += item.actual_cost_cents;
    map.set(item.category, prev);
  }

  return Array.from(map.entries()).map(([category, vals]) => ({
    category,
    label: BUDGET_CATEGORY_LABELS[category as (typeof BUDGET_CATEGORIES)[number]] ?? category,
    plannedBrl: Number((vals.plannedCents / 100).toFixed(2)),
    actualBrl: Number((vals.actualCents / 100).toFixed(2)),
  }));
}

export function aggregateCashflowByDate(
  transactions: ReadonlyArray<{
    due_date: string;
    direction: string;
    amount_cents: number;
    status: string;
  }>,
) {
  const map = new Map<string, { inflowCents: number; outflowCents: number }>();

  for (const tx of transactions) {
    if (tx.status === "cancelled") continue;
    const prev = map.get(tx.due_date) ?? { inflowCents: 0, outflowCents: 0 };
    if (tx.direction === "inflow") prev.inflowCents += tx.amount_cents;
    else prev.outflowCents += tx.amount_cents;
    map.set(tx.due_date, prev);
  }

  return Array.from(map.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-14)
    .map(([date, vals]) => ({
      date,
      inflowBrl: Number((vals.inflowCents / 100).toFixed(2)),
      outflowBrl: Number((vals.outflowCents / 100).toFixed(2)),
      netBrl: Number(((vals.inflowCents - vals.outflowCents) / 100).toFixed(2)),
    }));
}

export function aggregatePlatformAnalytics(params: {
  subscriptions: ReadonlyArray<{
    status: string;
    plans: { name: string; price_cents: number | null; billing_interval: string } | null;
  }>;
  leads: ReadonlyArray<{ status: string }>;
  events: ReadonlyArray<{ status: string }>;
  transactions: ReadonlyArray<{ revenue_bucket: string; amount_cents: number; status: string }>;
}) {
  let mrrCents = 0;
  let activeSubscriptions = 0;
  const planCounts = new Map<string, number>();

  for (const sub of params.subscriptions) {
    if (sub.status === "active" || sub.status === "trialing") {
      activeSubscriptions += 1;
      const planName = sub.plans?.name ?? "Sem plano";
      planCounts.set(planName, (planCounts.get(planName) ?? 0) + 1);
      if (sub.plans?.price_cents) {
        mrrCents +=
          sub.plans.billing_interval === "yearly"
            ? Math.round(sub.plans.price_cents / 12)
            : sub.plans.price_cents;
      }
    }
  }

  const leadMap = new Map<string, number>();
  for (const l of params.leads) {
    leadMap.set(l.status, (leadMap.get(l.status) ?? 0) + 1);
  }

  const eventMap = new Map<string, number>();
  for (const e of params.events) {
    eventMap.set(e.status, (eventMap.get(e.status) ?? 0) + 1);
  }

  let totalGmvCents = 0;
  let totalEvoraFeeCents = 0;
  for (const tx of params.transactions) {
    if (tx.status !== "settled") continue;
    if (tx.revenue_bucket === "gmv_gross") totalGmvCents += tx.amount_cents;
    if (tx.revenue_bucket === "evora_fee") totalEvoraFeeCents += tx.amount_cents;
  }

  return {
    mrrCents,
    activeSubscriptions,
    totalGmvCents,
    totalEvoraFeeCents,
    subscriptionsByPlan: Array.from(planCounts.entries()).map(([name, count]) => ({ name, count })),
    leadsByStatus: Array.from(leadMap.entries()).map(([status, count]) => ({ status, count })),
    eventsByStatus: Array.from(eventMap.entries()).map(([status, count]) => ({ status, count })),
  };
}
