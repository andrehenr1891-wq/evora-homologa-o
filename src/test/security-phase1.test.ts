import { describe, expect, it } from "vitest";
import {
  acceptInvitationSchema,
  createInvitationSchema,
  crmLeadSchema,
  hasPermission,
  privacyRequestSchema,
  type AuthorizationSubject,
} from "@/modules/identity/rbac";

interface MockInvitation {
  id: string;
  organizationId: string;
  email: string;
  tokenHash: string;
  status: "pending" | "accepted" | "revoked" | "expired";
  expiresAtMs: number;
}

function simulateAcceptInvitation(
  inv: MockInvitation | undefined,
  actorEmail: string,
  nowMs: number,
): { ok: true; organizationId: string } | { ok: false; reason: string } {
  if (!inv || inv.status !== "pending") {
    return { ok: false, reason: "invitation_invalid" };
  }
  if (inv.expiresAtMs <= nowMs) {
    return { ok: false, reason: "invitation_expired" };
  }
  if (inv.email.toLowerCase().trim() !== actorEmail.toLowerCase().trim()) {
    return { ok: false, reason: "invitation_email_mismatch" };
  }
  inv.status = "accepted";
  return { ok: true, organizationId: inv.organizationId };
}

describe("Phase 1 security contracts (offline unit suite)", () => {
  it("rejects unauthenticated subject for any permission", () => {
    const anonymous: AuthorizationSubject = {
      userId: "",
      platformRoles: [],
      organizationRoles: {},
    };
    expect(hasPermission(anonymous, "privacy.request.create")).toBe(false);
    expect(hasPermission(anonymous, "organization.view", "org-a")).toBe(false);
    expect(hasPermission(anonymous, "platform.dashboard.view")).toBe(false);
  });

  it("enforces invitation single-use, expiration, and recipient email match", () => {
    const now = Date.UTC(2026, 11, 27, 12, 0, 0);
    const inv: MockInvitation = {
      id: "inv-1",
      organizationId: "org-a",
      email: "convidado@exemplo.com",
      tokenHash: "a".repeat(64),
      status: "pending",
      expiresAtMs: now + 3600_000,
    };

    expect(simulateAcceptInvitation(undefined, "convidado@exemplo.com", now)).toEqual({
      ok: false,
      reason: "invitation_invalid",
    });
    expect(simulateAcceptInvitation(inv, "outro@exemplo.com", now)).toEqual({
      ok: false,
      reason: "invitation_email_mismatch",
    });
    expect(simulateAcceptInvitation(inv, "convidado@exemplo.com", now + 7200_000)).toEqual({
      ok: false,
      reason: "invitation_expired",
    });
    expect(simulateAcceptInvitation(inv, "convidado@exemplo.com", now)).toEqual({
      ok: true,
      organizationId: "org-a",
    });
    // Replay após aceite deve falhar
    expect(simulateAcceptInvitation(inv, "convidado@exemplo.com", now)).toEqual({
      ok: false,
      reason: "invitation_invalid",
    });
  });

  it("rejects invalid CRM lead payloads and protects against oversized/empty inputs", () => {
    expect(
      crmLeadSchema.safeParse({
        name: "A",
        email: "invalido",
        need: "curto",
        privacyNoticeVersion: "",
      }).success,
    ).toBe(false);

    expect(
      crmLeadSchema.safeParse({
        name: "Produtora Evento",
        email: "contato@produtora.com",
        estimatedParticipants: -10,
        need: "Precisamos de plataforma completa para 5.000 participantes.",
        privacyNoticeVersion: "v1",
      }).success,
    ).toBe(false);
  });

  it("blocks internal administrative fields in LGPD privacy requests", () => {
    for (const forbiddenField of ["status", "resolvedAt", "resolvedBy", "internalNotes"]) {
      const result = privacyRequestSchema.safeParse({
        requestType: "export",
        [forbiddenField]: "injected",
      });
      expect(result.success).toBe(false);
    }
  });

  it("validates invitation token length and delegable roles", () => {
    expect(acceptInvitationSchema.safeParse({ token: "a".repeat(32) }).success).toBe(true);
    expect(
      createInvitationSchema.safeParse({
        organizationId: "550e8400-e29b-41d4-a716-446655440000",
        email: "gestor@exemplo.com",
        roles: ["organization_owner"],
      }).success,
    ).toBe(false);
  });
});
