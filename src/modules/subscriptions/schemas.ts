import { z } from "zod";

export const BILLING_STATUSES = ["pending", "paid", "overdue", "cancelled", "refunded"] as const;

export function evaluatePlanEntitlement(limitValue: number, currentCount: number) {
  if (limitValue < 0) {
    return { unlimited: true, allowed: true, remaining: null };
  }
  const remaining = Math.max(0, limitValue - currentCount);
  return {
    unlimited: false,
    allowed: currentCount < limitValue,
    remaining,
  };
}

export const requestPlanChangeSchema = z.object({
  organizationId: z.string().uuid(),
  targetPlanId: z.string().uuid("Selecione um plano válido."),
});
