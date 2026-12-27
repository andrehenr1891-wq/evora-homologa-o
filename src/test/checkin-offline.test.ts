import { describe, expect, it } from "vitest";
import {
  evaluateOfflineCheckin,
  hashQrTokenHex,
  syncOfflineCheckinsSchema,
} from "@/modules/checkin/offline";

const ORG_ID = "11111111-1111-4111-8111-111111111111";
const EVENT_ID = "22222222-2222-4222-8222-222222222222";

describe("Phase 12 Offline Check-in and Sync", () => {
  it("hashes QR tokens with SHA-256 and evaluates local offline roster states", async () => {
    const token = "evora-qr-token-sample-123456";
    const hash = await hashQrTokenHex(token);
    expect(hash).toHaveLength(64);

    const roster = [
      {
        ticket_id: "t1",
        participant_name: "Ana Costa",
        ticket_type_name: "VIP",
        qr_token_hash_hex: hash,
        status: "issued",
        checked_in_at: null,
      },
    ];

    expect(evaluateOfflineCheckin(roster, [], hash).result).toBe("accepted_offline");
    expect(
      evaluateOfflineCheckin(
        roster,
        [{ qr_token: token, token_hash_hex: hash, scanned_at: new Date().toISOString() }],
        hash,
      ).result,
    ).toBe("duplicate_local");
    expect(evaluateOfflineCheckin(roster, [], "0".repeat(64)).result).toBe("invalid");
  });

  it("validates offline batch sync payload", () => {
    expect(
      syncOfflineCheckinsSchema.safeParse({
        organizationId: ORG_ID,
        eventId: EVENT_ID,
        deviceLabel: "portaria-norte",
        entries: [
          {
            qr_token: "evora-qr-token-sample-123456",
            scanned_at: "2027-01-10T12:00:00Z",
          },
        ],
      }).success,
    ).toBe(true);
  });
});
