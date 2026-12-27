import { describe, expect, it } from "vitest";
import { computeBudgetTotals, computeCashflowSummary } from "@/modules/finance/schemas";

describe("Phase 3 Budgets and Finance calculations", () => {
  it("computes budget planned subtotal, tax, actual total, and variance in integer cents", () => {
    const totals = computeBudgetTotals(
      [
        { quantity: 2, unit_cost_cents: 150000, actual_cost_cents: 320000 },
        { quantity: 1.5, unit_cost_cents: 100000, actual_cost_cents: 140000 },
      ],
      1000, // 10%
    );

    expect(totals.plannedSubtotalCents).toBe(450000);
    expect(totals.taxCents).toBe(45000);
    expect(totals.plannedTotalCents).toBe(495000);
    expect(totals.actualTotalCents).toBe(460000);
    expect(totals.varianceCents).toBe(-35000);
  });

  it("separates GMV, organizer revenue, EVORA fees, expenses, and pending payables/receivables", () => {
    const summary = computeCashflowSummary([
      {
        direction: "inflow",
        revenue_bucket: "gmv_gross",
        amount_cents: 1000000,
        status: "settled",
      },
      {
        direction: "inflow",
        revenue_bucket: "organizer_revenue",
        amount_cents: 900000,
        status: "settled",
      },
      {
        direction: "outflow",
        revenue_bucket: "evora_fee",
        amount_cents: 100000,
        status: "settled",
      },
      {
        direction: "outflow",
        revenue_bucket: "operational_expense",
        amount_cents: 250000,
        status: "pending",
      },
      {
        direction: "inflow",
        revenue_bucket: "organizer_revenue",
        amount_cents: 50000,
        status: "cancelled",
      },
    ]);

    expect(summary.gmvGrossCents).toBe(1000000);
    expect(summary.organizerRevenueCents).toBe(900000);
    expect(summary.evoraFeeCents).toBe(100000);
    expect(summary.expensesSettledCents).toBe(100000);
    expect(summary.payablePendingCents).toBe(250000);
    expect(summary.receivablePendingCents).toBe(0);
  });
});
