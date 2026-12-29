import { describe, expect, it } from "vitest";
import {
  canTransitionSubscriptionStatus,
  computeNextBillingDueDate,
  computeSaasRecurringMetrics,
  evaluateBillingGracePeriod,
} from "@/modules/subscriptions/lifecycle";

describe("FASE F — Assinaturas, Carência, Inadimplência e MRR/ARR", () => {
  it("valida transições de status de assinatura", () => {
    expect(canTransitionSubscriptionStatus("trialing", "active")).toBe(true);
    expect(canTransitionSubscriptionStatus("active", "past_due")).toBe(true);
    expect(canTransitionSubscriptionStatus("past_due", "active")).toBe(true);
    expect(canTransitionSubscriptionStatus("cancelled", "past_due")).toBe(false);
  });

  it("calcula próximo vencimento mensal e anual", () => {
    expect(computeNextBillingDueDate("2026-01-15T12:00:00.000Z", "monthly")).toBe(
      "2026-02-15T12:00:00.000Z",
    );
    expect(computeNextBillingDueDate("2026-01-15T12:00:00.000Z", "yearly")).toBe(
      "2027-01-15T12:00:00.000Z",
    );
  });

  it("avalia carência de 5 dias e restrição por inadimplência", () => {
    const nowMs = Date.parse("2026-12-28T12:00:00.000Z");

    const ok = evaluateBillingGracePeriod(
      [{ status: "paid", due_date: "2026-12-20T00:00:00.000Z", amount_cents: 19900 }],
      5,
      nowMs,
    );
    expect(ok).toEqual({
      inGracePeriod: false,
      restricted: false,
      overdueCount: 0,
      oldestOverdueDays: 0,
      overdueTotalCents: 0,
    });

    const inGrace = evaluateBillingGracePeriod(
      [{ status: "pending", due_date: "2026-12-25T12:00:00.000Z", amount_cents: 19900 }],
      5,
      nowMs,
    );
    expect(inGrace.inGracePeriod).toBe(true);
    expect(inGrace.restricted).toBe(false);
    expect(inGrace.oldestOverdueDays).toBe(3);

    const restricted = evaluateBillingGracePeriod(
      [{ status: "overdue", due_date: "2026-12-18T12:00:00.000Z", amount_cents: 29900 }],
      5,
      nowMs,
    );
    expect(restricted.inGracePeriod).toBe(false);
    expect(restricted.restricted).toBe(true);
    expect(restricted.overdueTotalCents).toBe(29900);
  });

  it("calcula MRR e ARR normalizando planos anuais", () => {
    const metrics = computeSaasRecurringMetrics([
      { status: "active", priceCents: 20000, billingInterval: "monthly" },
      { status: "active", priceCents: 120000, billingInterval: "yearly" },
      { status: "past_due", priceCents: 10000, billingInterval: "monthly" },
    ]);
    expect(metrics).toEqual({
      mrrCents: 30000,
      arrCents: 360000,
      activeCount: 2,
      pastDueCount: 1,
    });
  });
});
