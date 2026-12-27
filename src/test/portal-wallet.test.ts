import { describe, expect, it } from "vitest";
import { maskStockQuantity, transferTicketSchema } from "@/modules/portal/schemas";

describe("Phase 13 Public Portal and Participant Wallet", () => {
  it("hides remaining stock unless organizer explicitly enables showRemainingStock", () => {
    expect(maskStockQuantity(false, 100, 35)).toBeNull();
    expect(maskStockQuantity(true, 100, 35)).toBe(65);
  });

  it("validates ticket ownership transfer payload", () => {
    expect(
      transferTicketSchema.safeParse({
        ticketId: "11111111-1111-4111-8111-111111111111",
        participantName: "João Pereira",
        participantEmail: "joao@example.com",
      }).success,
    ).toBe(true);
  });
});
