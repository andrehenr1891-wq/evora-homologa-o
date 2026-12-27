import { describe, expect, it } from "vitest";
import {
  ORG_ROLE_CODES,
  PERMISSIONS,
  PLATFORM_ROLE_CODES,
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
  platformRoles: [],
  organizationRoles: { "org-a": ["organization_owner"] },
};

const adminOrgA: AuthorizationSubject = {
  userId: "user-admin-a",
  platformRoles: [],
  organizationRoles: { "org-a": ["organization_administrator"] },
};

const multiOrgUser: AuthorizationSubject = {
  userId: "user-multi",
  platformRoles: [],
  organizationRoles: {
    "org-a": ["organization_owner"],
    "org-b": ["collaborator"],
  },
};

const collaboratorOrgA: AuthorizationSubject = {
  userId: "user-collab-a",
  platformRoles: [],
  organizationRoles: { "org-a": ["collaborator"] },
};

const superAdmin: AuthorizationSubject = {
  userId: "user-super-admin",
  platformRoles: ["platform_super_admin"],
  organizationRoles: {},
};

const platformSupport: AuthorizationSubject = {
  userId: "user-support",
  platformRoles: ["platform_support"],
  organizationRoles: {},
};

describe("RBAC enterprise catalog and authorization", () => {
  it("contains 6 global roles, 13 organizational roles, and 52 stable permissions", () => {
    expect(PLATFORM_ROLE_CODES).toHaveLength(6);
    expect(ORG_ROLE_CODES).toHaveLength(13);
    expect(ROLE_CODES).toHaveLength(19);
    expect(PERMISSIONS).toHaveLength(52);
  });

  it("denies cross-tenant access between organization A and B", () => {
    expect(hasPermission(ownerOrgA, "organization.update", "org-a")).toBe(true);
    expect(hasPermission(ownerOrgA, "organization.update", "org-b")).toBe(false);
    expect(hasPermission(ownerOrgA, "organization.members.invite", "org-b")).toBe(false);
  });

  it("supports multiple organizations with distinct roles per user", () => {
    expect(hasPermission(multiOrgUser, "organization.update", "org-a")).toBe(true);
    expect(hasPermission(multiOrgUser, "organization.update", "org-b")).toBe(false);
    expect(hasPermission(multiOrgUser, "tickets.checkin.manage", "org-b")).toBe(true);
  });

  it("never escalates organization roles into platform admin permissions", () => {
    expect(hasPermission(ownerOrgA, "platform.admins.manage")).toBe(false);
    expect(hasPermission(ownerOrgA, "platform.organizations.manage")).toBe(false);
    expect(hasPermission(ownerOrgA, "platform.audit.view")).toBe(false);
    expect(hasPermission(superAdmin, "platform.admins.manage")).toBe(true);
    expect(hasPermission(superAdmin, "crm.leads.view")).toBe(true);
    expect(hasPermission(platformSupport, "platform.admins.manage")).toBe(false);
    expect(hasPermission(platformSupport, "platform.privacy.manage")).toBe(true);
  });

  it("blocks collaborator from inviting or managing organization", () => {
    expect(hasPermission(collaboratorOrgA, "organization.members.invite", "org-a")).toBe(false);
    expect(hasPermission(collaboratorOrgA, "organization.update", "org-a")).toBe(false);
    expect(canDelegateRole(collaboratorOrgA, "org-a", "collaborator")).toBe(false);
  });

  it("prevents delegating platform roles, organization_owner, or participant via org invite", () => {
    expect(canDelegateRole(ownerOrgA, "org-a", "event_manager")).toBe(true);
    expect(canDelegateRole(adminOrgA, "org-a", "ticket_manager")).toBe(true);
    expect(canDelegateRole(ownerOrgA, "org-a", "platform_super_admin")).toBe(false);
    expect(canDelegateRole(ownerOrgA, "org-a", "platform_administrator")).toBe(false);
    expect(canDelegateRole(ownerOrgA, "org-a", "organization_owner")).toBe(false);
    expect(canDelegateRole(ownerOrgA, "org-a", "participant")).toBe(false);
  });

  it("validates invitation, lead, and strict LGPD privacy request schemas", () => {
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
        roles: ["platform_super_admin"],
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
    expect(
      privacyRequestSchema.safeParse({
        requestType: "deletion",
        status: "completed",
      }).success,
    ).toBe(false);
  });
});
