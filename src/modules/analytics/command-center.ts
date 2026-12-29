export interface EventHealthSummary {
  eventId: string;
  title: string;
  status: string;
  startsAt: string | null;
  score: number;
  healthLevel: "healthy" | "attention" | "critical";
  overdueTasks: number;
  pendingSuppliers: number;
  pendingDeliverables: number;
  soldTickets: number;
  totalCapacity: number;
  revenueCents: number;
  plannedExpensesCents: number;
  factors: string[];
}

export function computeEventHealthScore(params: {
  overdueTasks: number;
  openTasks: number;
  pendingSuppliers: number;
  pendingDeliverables: number;
  soldTickets: number;
  totalCapacity: number;
  revenueCents: number;
  plannedExpensesCents: number;
}): {
  score: number;
  healthLevel: "healthy" | "attention" | "critical";
  factors: string[];
} {
  let score = 100;
  const factors: string[] = [];

  if (params.overdueTasks > 0) {
    const penalty = Math.min(35, params.overdueTasks * 10);
    score -= penalty;
    factors.push(`${params.overdueTasks} tarefa(s) atrasada(s) (-${penalty} pts)`);
  }

  if (params.pendingSuppliers > 0) {
    const penalty = Math.min(20, params.pendingSuppliers * 5);
    score -= penalty;
    factors.push(`${params.pendingSuppliers} pendência(s) de fornecedor (-${penalty} pts)`);
  }

  if (params.pendingDeliverables > 0) {
    const penalty = Math.min(20, params.pendingDeliverables * 5);
    score -= penalty;
    factors.push(`${params.pendingDeliverables} contrapartida(s) pendente(s) (-${penalty} pts)`);
  }

  if (params.plannedExpensesCents > 0 && params.revenueCents < params.plannedExpensesCents) {
    const gapRatio =
      (params.plannedExpensesCents - params.revenueCents) / params.plannedExpensesCents;
    if (gapRatio > 0.5) {
      score -= 20;
      factors.push("Receita realizada abaixo de 50% do orçamento planejado (-20 pts)");
    } else {
      score -= 10;
      factors.push("Receita realizada ainda abaixo do break-even (-10 pts)");
    }
  }

  if (params.totalCapacity > 0) {
    const occupancy = params.soldTickets / params.totalCapacity;
    if (occupancy >= 0.75) {
      factors.push(`Ocupação de ingressos em ${Math.round(occupancy * 100)}%`);
    }
  }

  const clamped = Math.max(0, Math.min(100, score));
  const healthLevel = clamped >= 75 ? "healthy" : clamped >= 50 ? "attention" : "critical";

  if (factors.length === 0) {
    factors.push("Operação dentro do cronograma e metas financeiras.");
  }

  return { score: clamped, healthLevel, factors };
}

export interface CommandCenterOverview {
  activeEventsCount: number;
  upcomingEventsCount: number;
  criticalEventsCount: number;
  overdueTasksCount: number;
  pendingSuppliersCount: number;
  pendingDeliverablesCount: number;
  totalTicketsSold: number;
  totalTicketRevenueCents: number;
  totalRealizedFinancialCents: number;
  totalPlannedExpensesCents: number;
  eventsHealth: EventHealthSummary[];
}

export function aggregateCommandCenterOverview(params: {
  events: ReadonlyArray<{ id: string; title: string; status: string; starts_at: string | null }>;
  tasks: ReadonlyArray<{ event_id: string; status: string; due_at: string | null }>;
  suppliers: ReadonlyArray<{ event_id: string; status: string }>;
  deliverables: ReadonlyArray<{ event_id: string | null; status: string }>;
  ticketTypes: ReadonlyArray<{ event_id: string; quantity_sold: number; quantity_total: number }>;
  orders: ReadonlyArray<{ event_id: string; total_cents: number; status: string }>;
  transactions: ReadonlyArray<{
    event_id: string | null;
    amount_cents: number;
    status: string;
    direction: string;
  }>;
  budgetItems: ReadonlyArray<{
    event_id: string | null;
    quantity: number;
    unit_cost_cents: number;
  }>;
  nowMs?: number;
}): CommandCenterOverview {
  const nowMs = params.nowMs ?? Date.now();
  const activeStatuses = new Set(["planning", "pending_approval", "published", "in_progress"]);

  const activeEventsCount = params.events.filter((e) => activeStatuses.has(e.status)).length;
  const upcomingEventsCount = params.events.filter(
    (e) => e.starts_at && Date.parse(e.starts_at) >= nowMs && e.status !== "cancelled",
  ).length;

  let overdueTasksCount = 0;
  let pendingSuppliersCount = 0;
  let pendingDeliverablesCount = 0;
  let criticalEventsCount = 0;

  const eventsHealth: EventHealthSummary[] = params.events.map((ev) => {
    const evTasks = params.tasks.filter((t) => t.event_id === ev.id);
    const openTasks = evTasks.filter((t) => t.status !== "done" && t.status !== "cancelled").length;
    const overdueTasks = evTasks.filter(
      (t) =>
        t.status !== "done" && t.status !== "cancelled" && t.due_at && Date.parse(t.due_at) < nowMs,
    ).length;

    const pendingSuppliers = params.suppliers.filter(
      (s) => s.event_id === ev.id && !["completed", "cancelled"].includes(s.status),
    ).length;

    const pendingDeliverables = params.deliverables.filter(
      (d) => d.event_id === ev.id && d.status !== "delivered" && d.status !== "approved",
    ).length;

    const evBatches = params.ticketTypes.filter((tt) => tt.event_id === ev.id);
    const soldTickets = evBatches.reduce((acc, tt) => acc + tt.quantity_sold, 0);
    const totalCapacity = evBatches.reduce((acc, tt) => acc + tt.quantity_total, 0);

    const revenueCents = params.orders
      .filter((o) => o.event_id === ev.id && o.status === "paid")
      .reduce((acc, o) => acc + o.total_cents, 0);

    const plannedExpensesCents = params.budgetItems
      .filter((b) => b.event_id === ev.id)
      .reduce((acc, b) => acc + b.quantity * b.unit_cost_cents, 0);

    overdueTasksCount += overdueTasks;
    pendingSuppliersCount += pendingSuppliers;
    pendingDeliverablesCount += pendingDeliverables;

    const health = computeEventHealthScore({
      overdueTasks,
      openTasks,
      pendingSuppliers,
      pendingDeliverables,
      soldTickets,
      totalCapacity,
      revenueCents,
      plannedExpensesCents,
    });

    if (health.healthLevel === "critical") {
      criticalEventsCount += 1;
    }

    return {
      eventId: ev.id,
      title: ev.title,
      status: ev.status,
      startsAt: ev.starts_at,
      score: health.score,
      healthLevel: health.healthLevel,
      overdueTasks,
      pendingSuppliers,
      pendingDeliverables,
      soldTickets,
      totalCapacity,
      revenueCents,
      plannedExpensesCents,
      factors: health.factors,
    };
  });

  const totalTicketsSold = params.ticketTypes.reduce((acc, t) => acc + t.quantity_sold, 0);
  const totalTicketRevenueCents = params.orders
    .filter((o) => o.status === "paid")
    .reduce((acc, o) => acc + o.total_cents, 0);
  const totalRealizedFinancialCents = params.transactions
    .filter((t) => t.status === "paid" && (t.direction === "inflow" || t.direction === "income"))
    .reduce((acc, t) => acc + t.amount_cents, 0);
  const totalPlannedExpensesCents = params.budgetItems.reduce(
    (acc, b) => acc + b.quantity * b.unit_cost_cents,
    0,
  );

  return {
    activeEventsCount,
    upcomingEventsCount,
    criticalEventsCount,
    overdueTasksCount,
    pendingSuppliersCount,
    pendingDeliverablesCount,
    totalTicketsSold,
    totalTicketRevenueCents,
    totalRealizedFinancialCents,
    totalPlannedExpensesCents,
    eventsHealth,
  };
}
