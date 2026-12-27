import { describe, expect, it } from "vitest";
import {
  createPhotoAssetSchema,
  createPhotoGallerySchema,
  createSportsCategorySchema,
  createSportsRegistrationSchema,
  formatRaceTimeMs,
} from "@/modules/sports/schemas";

const ORG_ID = "11111111-1111-4111-8111-111111111111";
const EVENT_ID = "22222222-2222-4222-8222-222222222222";
const CAT_ID = "33333333-3333-4333-8333-333333333333";

describe("Phase 8 Sports and Photography schemas", () => {
  it("formats race times from milliseconds to HH:MM:SS", () => {
    expect(formatRaceTimeMs(3723000)).toBe("01:02:03");
    expect(formatRaceTimeMs(null)).toBe("-");
  });

  it("validates sports categories, athlete registrations, galleries, and photo assets", () => {
    expect(
      createSportsCategorySchema.safeParse({
        organizationId: ORG_ID,
        eventId: EVENT_ID,
        name: "10K Geral Masculino",
        modality: "Corrida de rua",
        distanceKm: 10,
      }).success,
    ).toBe(true);

    expect(
      createSportsRegistrationSchema.safeParse({
        organizationId: ORG_ID,
        eventId: EVENT_ID,
        categoryId: CAT_ID,
        athleteName: "Carlos Souza",
        tshirtSize: "M",
        bibNumber: 1042,
      }).success,
    ).toBe(true);

    expect(
      createPhotoGallerySchema.safeParse({
        organizationId: ORG_ID,
        eventId: EVENT_ID,
        title: "Chegada 10K",
      }).success,
    ).toBe(true);

    expect(
      createPhotoAssetSchema.safeParse({
        organizationId: ORG_ID,
        galleryId: CAT_ID,
        title: "Foto Chegada #1042",
        bibTag: "1042",
        storagePath: `${ORG_ID}/${CAT_ID}/foto.jpg`,
        priceCents: 2500,
      }).success,
    ).toBe(true);
  });
});
