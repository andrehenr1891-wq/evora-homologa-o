import { z } from "zod";

export interface OfflineRosterEntry {
  ticket_id: string;
  participant_name: string;
  ticket_type_name: string;
  qr_token_hash_hex: string;
  status: string;
  checked_in_at: string | null;
}

export interface OfflineCheckinQueueItem {
  qr_token: string;
  token_hash_hex: string;
  scanned_at: string;
}

export async function hashQrTokenHex(token: string): Promise<string> {
  const bytes = new TextEncoder().encode(token.trim());
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export function evaluateOfflineCheckin(
  roster: ReadonlyArray<OfflineRosterEntry>,
  pendingQueue: ReadonlyArray<OfflineCheckinQueueItem>,
  tokenHashHex: string,
) {
  if (pendingQueue.some((q) => q.token_hash_hex === tokenHashHex)) {
    return { result: "duplicate_local" as const, participantName: null };
  }

  const entry = roster.find((r) => r.qr_token_hash_hex === tokenHashHex);
  if (!entry) {
    return { result: "invalid" as const, participantName: null };
  }

  if (entry.status === "cancelled" || entry.status === "refunded") {
    return { result: "cancelled" as const, participantName: entry.participant_name };
  }

  if (entry.status === "checked_in") {
    return { result: "already_checked_in" as const, participantName: entry.participant_name };
  }

  return {
    result: "accepted_offline" as const,
    participantName: entry.participant_name,
    ticketTypeName: entry.ticket_type_name,
  };
}

export const syncOfflineCheckinsSchema = z.object({
  organizationId: z.string().uuid(),
  eventId: z.string().uuid("Selecione um evento válido."),
  deviceLabel: z.string().trim().min(2).max(80),
  entries: z
    .array(
      z.object({
        qr_token: z.string().trim().min(8).max(200),
        scanned_at: z.string().datetime({ offset: true }),
      }),
    )
    .min(1, "Nenhum check-in pendente para sincronizar.")
    .max(500),
});
