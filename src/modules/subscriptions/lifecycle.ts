import { z } from "zod";

export type SubscriptionState = "trialing" | "active" | "past_due" | "cancelled";

const SUBSCRIPTION_TRANSITIONS: Record<SubscriptionState, ReadonlyArray<SubscriptionState>> = {
  trialing: ["active", "past_due", "cancelled"],
  active: ["past_due", "cancelled"],
  past_due: ["active", "cancelled"],
  cancelled: ["active"],
};

export function canTransitionSubscriptionStatus(
  from: SubscriptionState,
  to: SubscriptionState,
): boolean {
  return SUBSCRIPTION_TRANSITIONS[from].includes(to);
}

export function computeNextBillingDueDate(
  fromIso: string,
  billingInterval: "monthly" | "yearly" | "custom",
): string {
  const base = new Date(fromIso);
  if (Number.isNaN(base.getTime())) {
    throw new Error("Data base de faturamento inválida.");
  }
  const next = new Date(base.getTime());
  if (billingInterval === "yearly") {
    next.setUTCFullYear(next.getUTCFullYear() + 1);
  } else {
    next.setUTCMonth(next.getUTCMonth() + 1);
  }
  return next.toISOString();
}

export interface BillingGraceEvaluation {
  inGracePeriod: boolean;
  restricted: boolean;
  overdueCount: number;
  oldestOverdueDays: number;
  overdueTotalCents: number;
}

/**
 * Evaluates subscription delinquency and grace period (default 5 days)
 * from real billing_records.
 */
export function evaluateBillingGracePeriod(
  records: ReadonlyArray<{ status: string; due_date: string; amount_cents: number }>,
  graceDays: number = 5,
  nowMs: number = Date.now(),
): BillingGraceEvaluation {
  const overdue = records.filter((r) => {
    if (r.status === "overdue") return true;
    if (r.status === "pending") {
      const dueMs = Date.parse(r.due_date);
      return Number.isFinite(dueMs) && dueMs < nowMs;
    }
    return false;
  });

  if (overdue.length === 0) {
    return {
      inGracePeriod: false,
      restricted: false,
      overdueCount: 0,
      oldestOverdueDays: 0,
      overdueTotalCents: 0,
    };
  }

  const oldestDueMs = Math.min(
    ...overdue.map((r) => Date.parse(r.due_date)).filter((ms) => Number.isFinite(ms)),
  );
  const oldestOverdueDays = Number.isFinite(oldestDueMs)
    ? Math.max(1, Math.floor((nowMs - oldestDueMs) / 86_400_000))
    : 1;
  const overdueTotalCents = overdue.reduce((acc, r) => acc + Math.max(0, r.amount_cents), 0);

  return {
    inGracePeriod: oldestOverdueDays <= graceDays,
    restricted: oldestOverdueDays > graceDays,
    overdueCount: overdue.length,
    oldestOverdueDays,
    overdueTotalCents,
  };
}

export function computeSaasRecurringMetrics(
  subscriptions: ReadonlyArray<{
    status: string;
    priceCents: number;
    billingInterval: string;
  }>,
): { mrrCents: number; arrCents: number; activeCount: number; pastDueCount: number } {
  let mrrCents = 0;
  let activeCount = 0;
  let pastDueCount = 0;

  for (const sub of subscriptions) {
    if (sub.status === "active" || sub.status === "trialing") {
      activeCount += 1;
      const monthly =
        sub.billingInterval === "yearly" ? Math.round(sub.priceCents / 12) : sub.priceCents;
      mrrCents += Math.max(0, monthly);
    } else if (sub.status === "past_due") {
      pastDueCount += 1;
    }
  }

  return {
    mrrCents,
    arrCents: mrrCents * 12,
    activeCount,
    pastDueCount,
  };
}

export const recordBillingChargeSchema = z.object({
  organizationId: z.string().uuid(),
  subscriptionId: z.string().uuid(),
  planId: z.string().uuid(),
  amountCents: z.number().int().nonnegative(),
  dueDate: z.string().min(8),
  status: z.enum(["pending", "paid", "overdue", "cancelled", "refunded"]).default("pending"),
});
