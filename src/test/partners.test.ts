import { describe, expect, it } from "vitest";
import {
  createDeliverableSchema,
  createEngagementSchema,
  createSponsorSchema,
  createSponsorshipContractSchema,
  createSupplierSchema,
} from "@/modules/partners/schemas";

const ORG_ID = "11111111-1111-4111-8111-111111111111";
const EVENT_ID = "22222222-2222-4222-8222-222222222222";
const PARTNER_ID = "33333333-3333-4333-8333-333333333333";

describe("Phase 4 Suppliers and Sponsors schemas", () => {
  it("validates supplier and event engagement payloads", () => {
    expect(
      createSupplierSchema.safeParse({
        organizationId: ORG_ID,
        name: "Som & Luz BH",
        category: "Audiovisual",
        email: "contato@somluz.example",
      }).success,
    ).toBe(true);

    expect(
      createEngagementSchema.safeParse({
        organizationId: ORG_ID,
        eventId: EVENT_ID,
        supplierId: PARTNER_ID,
        serviceDescription: "Sonorização palco principal",
        quotedAmountCents: 1200000,
      }).success,
    ).toBe(true);
  });

  it("validates sponsor, sponsorship contract, and deliverable payloads", () => {
    expect(
      createSponsorSchema.safeParse({
        organizationId: ORG_ID,
        name: "Banco Parceiro",
        segment: "Financeiro",
      }).success,
    ).toBe(true);

    expect(
      createSponsorshipContractSchema.safeParse({
        organizationId: ORG_ID,
        eventId: EVENT_ID,
        sponsorId: PARTNER_ID,
        packageName: "Cota Master",
        amountCents: 5000000,
      }).success,
    ).toBe(true);

    expect(
      createDeliverableSchema.safeParse({
        organizationId: ORG_ID,
        contractId: PARTNER_ID,
        title: "Logotipo no pórtico de largada",
      }).success,
    ).toBe(true);
  });
});
