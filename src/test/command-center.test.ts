import { describe, expect, it } from "vitest";
import {
  aggregateCommandCenterOverview,
  computeEventHealthScore,
} from "@/modules/analytics/command-center";

describe("FASE H — EVORA Command Center & Saúde Operacional", () => {
  it("calcula score objetivo de saúde do evento penalizando atrasos e pendências", () => {
    const healthy = computeEventHealthScore({
      overdueTasks: 0,
      openTasks: 2,
      pendingSuppliers: 0,
      pendingDeliverables: 0,
      soldTickets: 80,
      totalCapacity: 100,
      revenueCents: 200_000,
      plannedExpensesCents: 150_000,
    });
    expect(healthy.score).toBe(100);
    expect(healthy.healthLevel).toBe("healthy");

    const critical = computeEventHealthScore({
      overdueTasks: 3,
      openTasks: 5,
      pendingSuppliers: 2,
      pendingDeliverables: 2,
      soldTickets: 5,
      totalCapacity: 100,
      revenueCents: 10_000,
      plannedExpensesCents: 500_000,
    });
    expect(critical.score).toBeLessThan(50);
    expect(critical.healthLevel).toBe("critical");
    expect(critical.factors.length).toBeGreaterThanOrEqual(3);
  });

  it("consolida indicadores do Command Center a partir de dados reais", () => {
    const nowMs = Date.parse("2026-12-28T12:00:00Z");
    const overview = aggregateCommandCenterOverview({
      events: [
        {
          id: "ev-1",
          title: "EVORA Summit",
          status: "published",
          starts_at: "2027-02-10T10:00:00Z",
        },
      ],
      tasks: [{ event_id: "ev-1", status: "todo", due_at: "2026-12-20T10:00:00Z" }],
      suppliers: [{ event_id: "ev-1", status: "pending" }],
      deliverables: [{ event_id: "ev-1", status: "pending" }],
      ticketTypes: [{ event_id: "ev-1", quantity_sold: 40, quantity_total: 100 }],
      orders: [{ event_id: "ev-1", total_cents: 400_000, status: "paid" }],
      transactions: [
        { event_id: "ev-1", amount_cents: 400_000, status: "paid", direction: "inflow" },
      ],
      budgetItems: [{ event_id: "ev-1", quantity: 1, unit_cost_cents: 300_000 }],
      nowMs,
    });

    expect(overview.activeEventsCount).toBe(1);
    expect(overview.upcomingEventsCount).toBe(1);
    expect(overview.overdueTasksCount).toBe(1);
    expect(overview.pendingSuppliersCount).toBe(1);
    expect(overview.pendingDeliverablesCount).toBe(1);
    expect(overview.totalTicketsSold).toBe(40);
    expect(overview.totalTicketRevenueCents).toBe(400_000);
    expect(overview.eventsHealth[0]?.score).toBe(80);
  });
});
