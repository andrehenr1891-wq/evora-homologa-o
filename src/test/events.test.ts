import { describe, expect, it } from "vitest";
import {
  createEventDocumentSchema,
  createEventLocationSchema,
  createEventSchema,
  createEventTaskSchema,
  slugifyEventTitle,
} from "@/modules/events/schemas";

const ORG_ID = "11111111-1111-4111-8111-111111111111";
const EVENT_ID = "22222222-2222-4222-8222-222222222222";

describe("Phase 2 Core of Events schemas", () => {
  it("normalizes accented titles into valid URL slugs", () => {
    expect(slugifyEventTitle("Congresso Técnico de Produção — BH 2027!")).toBe(
      "congresso-tecnico-de-producao-bh-2027",
    );
  });

  it("rejects events where endsAt is earlier than startsAt", () => {
    const res = createEventSchema.safeParse({
      organizationId: ORG_ID,
      title: "Corrida EVORA",
      slug: "corrida-evora",
      startsAt: "2027-05-10T10:00:00Z",
      endsAt: "2027-05-10T08:00:00Z",
    });
    expect(res.success).toBe(false);
  });

  it("accepts valid event, location, task, and document payloads", () => {
    expect(
      createEventSchema.safeParse({
        organizationId: ORG_ID,
        title: "Festival EVORA",
        slug: "festival-evora",
        startsAt: "2027-06-01T14:00:00Z",
        endsAt: "2027-06-01T22:00:00Z",
        capacity: 1500,
      }).success,
    ).toBe(true);

    expect(
      createEventLocationSchema.safeParse({
        organizationId: ORG_ID,
        eventId: EVENT_ID,
        name: "Expominas",
        city: "Belo Horizonte",
        isOnline: false,
      }).success,
    ).toBe(true);

    expect(
      createEventTaskSchema.safeParse({
        organizationId: ORG_ID,
        eventId: EVENT_ID,
        title: "Confirmar alvará",
        priority: "high",
      }).success,
    ).toBe(true);

    expect(
      createEventDocumentSchema.safeParse({
        organizationId: ORG_ID,
        eventId: EVENT_ID,
        title: "Contrato Arena",
        category: "contract",
        storagePath: `${ORG_ID}/${EVENT_ID}/contrato.pdf`,
        sizeBytes: 1024,
      }).success,
    ).toBe(true);
  });
});
