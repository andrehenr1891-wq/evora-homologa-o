import { describe, expect, it } from "vitest";
import {
  createCouponSchema,
  createTicketOrderSchema,
  createTicketTypeSchema,
  performCheckinSchema,
} from "@/modules/tickets/schemas";

const ORG_ID = "11111111-1111-4111-8111-111111111111";
const EVENT_ID = "22222222-2222-4222-8222-222222222222";
const TYPE_ID = "33333333-3333-4333-8333-333333333333";

describe("Phase 5 EVORA Tickets schemas", () => {
  it("validates ticket types and normalizes coupon codes to uppercase", () => {
    expect(
      createTicketTypeSchema.safeParse({
        organizationId: ORG_ID,
        eventId: EVENT_ID,
        name: "1º Lote VIP",
        priceCents: 15000,
        quantityTotal: 200,
      }).success,
    ).toBe(true);

    const coupon = createCouponSchema.safeParse({
      organizationId: ORG_ID,
      eventId: EVENT_ID,
      code: "evora10",
      discountType: "percent_bps",
      discountValue: 1000,
    });
    expect(coupon.success).toBe(true);
    if (coupon.success) expect(coupon.data.code).toBe("EVORA10");
  });

  it("validates order checkout and QR check-in payloads", () => {
    expect(
      createTicketOrderSchema.safeParse({
        eventId: EVENT_ID,
        ticketTypeId: TYPE_ID,
        quantity: 1,
        buyerName: "Maria Silva",
        buyerEmail: "maria@example.com",
        participantNames: ["Maria Silva"],
      }).success,
    ).toBe(true);

    expect(
      performCheckinSchema.safeParse({
        organizationId: ORG_ID,
        eventId: EVENT_ID,
        qrToken: "a1b2c3d4e5f6a1b2c3d4e5f6",
      }).success,
    ).toBe(true);
  });
});
