import { describe, expect, it } from "vitest";
import {
  ROLE_CODES,
  acceptInvitationSchema,
  canDelegateRole,
  createInvitationSchema,
  crmLeadSchema,
  hasPermission,
  privacyRequestSchema,
  type AuthorizationSubject,
} from "@/modules/identity/rbac";

const ownerOrgA: AuthorizationSubject = {
  userId: "user-owner-a",
  isPlatformAdmin: false,
  organizationRoles: { "org-a": ["organization_owner"] },
};

const collaboratorOrgA: AuthorizationSubject = {
  userId: "user-collab-a",
  isPlatformAdmin: false,
  organizationRoles: { "org-a": ["collaborator"] },
};

const platformAdmin: AuthorizationSubject = {
  userId: "user-master",
  isPlatformAdmin: true,
  organizationRoles: {},
};

describe("RBAC catalog and authorization", () => {
  it("contains all 11 canonical Master Prompt roles", () => {
    expect(ROLE_CODES).toHaveLength(11);
    expect(ROLE_CODES).toContain("master_administrator");
    expect(ROLE_CODES).toContain("organization_owner");
    expect(ROLE_CODES).toContain("participant");
  });

  it("denies cross-tenant access between organization A and B", () => {
    expect(hasPermission(ownerOrgA, "organization.update", "org-a")).toBe(true);
    expect(hasPermission(ownerOrgA, "organization.update", "org-b")).toBe(false);
    expect(hasPermission(ownerOrgA, "member.invite", "org-b")).toBe(false);
  });

  it("never escalates organization roles into platform admin permissions", () => {
    expect(hasPermission(ownerOrgA, "platform.admin.manage")).toBe(false);
    expect(hasPermission(ownerOrgA, "crm.leads.read")).toBe(false);
    expect(hasPermission(ownerOrgA, "audit.read.platform")).toBe(false);
    expect(hasPermission(platformAdmin, "platform.admin.manage")).toBe(true);
    expect(hasPermission(platformAdmin, "crm.leads.read")).toBe(true);
  });

  it("blocks collaborator from inviting or managing organization", () => {
    expect(hasPermission(collaboratorOrgA, "member.invite", "org-a")).toBe(false);
    expect(hasPermission(collaboratorOrgA, "organization.update", "org-a")).toBe(false);
    expect(canDelegateRole(collaboratorOrgA, "org-a", "collaborator")).toBe(false);
  });

  it("prevents delegating master_administrator, organization_owner, or participant via org invite", () => {
    expect(canDelegateRole(ownerOrgA, "org-a", "event_manager")).toBe(true);
    expect(canDelegateRole(ownerOrgA, "org-a", "master_administrator")).toBe(false);
    expect(canDelegateRole(ownerOrgA, "org-a", "organization_owner")).toBe(false);
    expect(canDelegateRole(ownerOrgA, "org-a", "participant")).toBe(false);
  });

  it("validates invitation, lead, and privacy request schemas", () => {
    expect(
      createInvitationSchema.safeParse({
        organizationId: "550e8400-e29b-41d4-a716-446655440000",
        email: " Convidado@Exemplo.com ",
        roles: ["event_manager"],
      }).success,
    ).toBe(true);

    expect(
      createInvitationSchema.safeParse({
        organizationId: "550e8400-e29b-41d4-a716-446655440000",
        email: "evil@exemplo.com",
        roles: ["master_administrator"],
      }).success,
    ).toBe(false);

    expect(acceptInvitationSchema.safeParse({ token: "short" }).success).toBe(false);

    expect(
      crmLeadSchema.safeParse({
        name: "Ana",
        email: "ana@exemplo.com",
        need: "Quero conhecer o ecossistema para congresso anual.",
        privacyNoticeVersion: "minuta-v1",
      }).success,
    ).toBe(true);

    expect(privacyRequestSchema.safeParse({ requestType: "export" }).success).toBe(true);
  });
});
