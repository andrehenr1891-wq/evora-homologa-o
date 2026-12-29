import QRCode from "qrcode";
import { describe, expect, it } from "vitest";
import { evaluateOfflineCheckin, hashQrTokenHex } from "@/modules/checkin/offline";

describe("FASE E — Carteira QR Code & Check-in Offline PWA", () => {
  it("gera QR Code SVG válido e escaneável para ingresso individual", async () => {
    const svg = await QRCode.toString("evora:ticket:11111111-1111-4111-8111-111111111111", {
      type: "svg",
    });
    expect(svg).toContain("<svg");
    expect(svg).toContain("</svg>");
  });

  it("resolve conflitos locais de check-in offline (aceito, duplicado, já utilizado, inválido)", async () => {
    const validToken = "EVORA-TOKEN-001";
    const validHash = await hashQrTokenHex(validToken);
    const usedHash = await hashQrTokenHex("EVORA-TOKEN-USED");

    const roster = [
      {
        ticket_id: "t1",
        participant_name: "Ana Silva",
        ticket_type_name: "VIP",
        qr_token_hash_hex: validHash,
        status: "issued",
        checked_in_at: null,
      },
      {
        ticket_id: "t2",
        participant_name: "Bruno Costa",
        ticket_type_name: "Pista",
        qr_token_hash_hex: usedHash,
        status: "checked_in",
        checked_in_at: "2026-12-28T18:00:00Z",
      },
    ];

    expect(evaluateOfflineCheckin(roster, [], validHash).result).toBe("accepted_offline");
    expect(
      evaluateOfflineCheckin(
        roster,
        [{ qr_token: validToken, token_hash_hex: validHash, scanned_at: "2026-12-28T18:01:00Z" }],
        validHash,
      ).result,
    ).toBe("duplicate_local");
    expect(evaluateOfflineCheckin(roster, [], usedHash).result).toBe("already_checked_in");
    expect(evaluateOfflineCheckin(roster, [], "deadbeef").result).toBe("invalid");
  });
});
