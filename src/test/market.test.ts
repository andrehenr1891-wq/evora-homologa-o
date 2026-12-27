import { describe, expect, it } from "vitest";
import {
  computeMarketplaceCommission,
  createListingSchema,
  createMarketOrderSchema,
  createMarketReviewSchema,
} from "@/modules/market/schemas";

const ORG_ID = "11111111-1111-4111-8111-111111111111";
const SELLER_ID = "22222222-2222-4222-8222-222222222222";
const CAT_ID = "33333333-3333-4333-8333-333333333333";
const LISTING_ID = "44444444-4444-4444-8444-444444444444";
const ORDER_ID = "55555555-5555-4555-8555-555555555555";

describe("Phase 6 EVORA Market schemas and commissions", () => {
  it("computes marketplace commission and seller net in integer cents", () => {
    const res = computeMarketplaceCommission(250000, 1000); // R$ 2.500,00 at 10%
    expect(res.grossAmountCents).toBe(250000);
    expect(res.commissionCents).toBe(25000);
    expect(res.sellerNetCents).toBe(225000);
  });

  it("validates listings, quote orders, and post-completion reviews", () => {
    expect(
      createListingSchema.safeParse({
        organizationId: ORG_ID,
        categoryId: CAT_ID,
        title: "Cobertura Fotográfica Completa",
        description: "Equipe com 3 fotógrafos e entrega em 24h.",
        pricingMode: "fixed_from",
        basePriceCents: 350000,
      }).success,
    ).toBe(true);

    expect(
      createMarketOrderSchema.safeParse({
        buyerOrganizationId: ORG_ID,
        sellerOrganizationId: SELLER_ID,
        listingId: LISTING_ID,
        requestNotes: "Evento corporativo para 400 pessoas em BH.",
      }).success,
    ).toBe(true);

    expect(
      createMarketReviewSchema.safeParse({
        orderId: ORDER_ID,
        buyerOrganizationId: ORG_ID,
        listingId: LISTING_ID,
        rating: 5,
        comment: "Excelente entrega.",
      }).success,
    ).toBe(true);
  });
});
