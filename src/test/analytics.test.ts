import { describe, expect, it } from "vitest";
import {
  aggregateBudgetByCategory,
  aggregateCashflowByDate,
  aggregatePlatformAnalytics,
  computeEventBreakEven,
} from "@/modules/analytics/metrics";

describe("Analytics, Break-Even, and Platform Metrics", () => {
  it("computes event break-even ticket count and coverage percent", () => {
    const res = computeEventBreakEven(1000000, [
      { price_cents: 10000, quantity_total: 200, quantity_sold: 40 },
    ]);
    expect(res.avgTicketCents).toBe(10000);
    expect(res.breakEvenTickets).toBe(100);
    expect(res.soldTickets).toBe(40);
    expect(res.remainingTicketsToBreakEven).toBe(60);
    expect(res.coveragePercent).toBe(40);
  });

  it("aggregates budget planned vs actual by category and cashflow by date", () => {
    const budgetChart = aggregateBudgetByCategory([
      { category: "structure", quantity: 2, unit_cost_cents: 50000, actual_cost_cents: 110000 },
      { category: "structure", quantity: 1, unit_cost_cents: 20000, actual_cost_cents: 20000 },
    ]);
    expect(budgetChart).toEqual([
      { category: "structure", label: "Estrutura", plannedBrl: 1200, actualBrl: 1300 },
    ]);

    const cashflow = aggregateCashflowByDate([
      { due_date: "2027-01-10", direction: "inflow", amount_cents: 50000, status: "settled" },
      { due_date: "2027-01-10", direction: "outflow", amount_cents: 20000, status: "pending" },
    ]);
    expect(cashflow).toEqual([
      { date: "2027-01-10", inflowBrl: 500, outflowBrl: 200, netBrl: 300 },
    ]);
  });

  it("aggregates real platform MRR, subscriptions, and GMV", () => {
    const platform = aggregatePlatformAnalytics({
      subscriptions: [
        {
          status: "active",
          plans: { name: "PRO", price_cents: 9900, billing_interval: "monthly" },
        },
        {
          status: "active",
          plans: { name: "ENTERPRISE (COMPLETO)", price_cents: null, billing_interval: "custom" },
        },
      ],
      leads: [{ status: "new" }, { status: "new" }, { status: "won" }],
      events: [{ status: "published" }],
      transactions: [
        { revenue_bucket: "gmv_gross", amount_cents: 500000, status: "settled" },
        { revenue_bucket: "evora_fee", amount_cents: 25000, status: "settled" },
      ],
    });
    expect(platform.activeSubscriptions).toBe(2);
    expect(platform.mrrCents).toBe(9900);
    expect(platform.totalGmvCents).toBe(500000);
    expect(platform.totalEvoraFeeCents).toBe(25000);
  });
});
