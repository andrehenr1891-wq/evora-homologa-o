import { describe, expect, it } from "vitest";
import { evaluatePlanEntitlement, requestPlanChangeSchema } from "@/modules/subscriptions/schemas";

const ORG_ID = "11111111-1111-4111-8111-111111111111";
const PLAN_ID = "22222222-2222-4222-8222-222222222222";

describe("Phase 10 Subscriptions and Plan Entitlements", () => {
  it("enforces finite plan limits and allows unlimited (-1) enterprise plans", () => {
    expect(evaluatePlanEntitlement(2, 1)).toEqual({
      unlimited: false,
      allowed: true,
      remaining: 1,
    });
    expect(evaluatePlanEntitlement(2, 2)).toEqual({
      unlimited: false,
      allowed: false,
      remaining: 0,
    });
    expect(evaluatePlanEntitlement(-1, 500)).toEqual({
      unlimited: true,
      allowed: true,
      remaining: null,
    });
  });

  it("validates plan change request payload", () => {
    expect(
      requestPlanChangeSchema.safeParse({
        organizationId: ORG_ID,
        targetPlanId: PLAN_ID,
      }).success,
    ).toBe(true);
  });
});
