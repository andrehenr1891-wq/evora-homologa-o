import { z } from "zod";

export const PLATFORM_ROLE_CODES = [
  "platform_super_admin",
  "platform_administrator",
  "platform_support",
  "platform_finance",
  "platform_commercial",
  "platform_auditor",
] as const;

export const ORG_ROLE_CODES = [
  "organization_owner",
  "organization_administrator",
  "event_manager",
  "event_coordinator",
  "financial_manager",
  "commercial_manager",
  "production_manager",
  "ticket_manager",
  "marketing_manager",
  "team_manager",
  "supplier_manager",
  "collaborator",
  "participant",
] as const;

export const ROLE_CODES = [...PLATFORM_ROLE_CODES, ...ORG_ROLE_CODES] as const;

export type PlatformRoleCode = (typeof PLATFORM_ROLE_CODES)[number];
export type OrgRoleCode = (typeof ORG_ROLE_CODES)[number];
export type RoleCode = (typeof ROLE_CODES)[number];
export type RoleScope = "platform" | "organization" | "event" | "self";

export const ROLE_CATALOG: Record<
  RoleCode,
  { scope: RoleScope; description: string; delegableByOrgManager: boolean }
> = {
  // Papéis globais (6)
  platform_super_admin: {
    scope: "platform",
    description: "Superadministrador global da plataforma EVORA",
    delegableByOrgManager: false,
  },
  platform_administrator: {
    scope: "platform",
    description: "Administrador operacional global da plataforma EVORA",
    delegableByOrgManager: false,
  },
  platform_support: {
    scope: "platform",
    description: "Suporte técnico e atendimento da plataforma EVORA",
    delegableByOrgManager: false,
  },
  platform_finance: {
    scope: "platform",
    description: "Equipe financeira global da plataforma EVORA",
    delegableByOrgManager: false,
  },
  platform_commercial: {
    scope: "platform",
    description: "Equipe comercial global da plataforma EVORA",
    delegableByOrgManager: false,
  },
  platform_auditor: {
    scope: "platform",
    description: "Auditor de conformidade e segurança da plataforma EVORA",
    delegableByOrgManager: false,
  },
  // Papéis organizacionais, de evento e participante (13)
  organization_owner: {
    scope: "organization",
    description: "Proprietário da organização",
    delegableByOrgManager: false,
  },
  organization_administrator: {
    scope: "organization",
    description: "Administrador da organização",
    delegableByOrgManager: true,
  },
  financial_manager: {
    scope: "organization",
    description: "Gestor financeiro da organização",
    delegableByOrgManager: true,
  },
  commercial_manager: {
    scope: "organization",
    description: "Gestor comercial e CRM da organização",
    delegableByOrgManager: true,
  },
  event_manager: {
    scope: "event",
    description: "Gestor completo de eventos atribuídos",
    delegableByOrgManager: true,
  },
  event_coordinator: {
    scope: "event",
    description: "Coordenador operacional de eventos atribuídos",
    delegableByOrgManager: true,
  },
  production_manager: {
    scope: "event",
    description: "Gestor de produção executiva de eventos",
    delegableByOrgManager: true,
  },
  ticket_manager: {
    scope: "event",
    description: "Gestor de ingressos, lotes e check-in",
    delegableByOrgManager: true,
  },
  marketing_manager: {
    scope: "event",
    description: "Gestor de marketing e divulgação",
    delegableByOrgManager: true,
  },
  team_manager: {
    scope: "event",
    description: "Gestor de equipes e escalas",
    delegableByOrgManager: true,
  },
  supplier_manager: {
    scope: "event",
    description: "Gestor de fornecedores e marketplace",
    delegableByOrgManager: true,
  },
  collaborator: {
    scope: "event",
    description: "Colaborador operacional de evento",
    delegableByOrgManager: true,
  },
  participant: {
    scope: "self",
    description: "Participante com acesso aos próprios ingressos e dados",
    delegableByOrgManager: false,
  },
};

export const PERMISSIONS = [
  // PLATFORM
  "platform.dashboard.view",
  "platform.organizations.view",
  "platform.organizations.manage",
  "platform.users.view",
  "platform.users.manage",
  "platform.settings.manage",
  "platform.audit.view",
  "platform.finance.view",
  "platform.commercial.manage",
  "platform.admins.manage",
  "platform.privacy.manage",
  // ORGANIZATION
  "organization.view",
  "organization.update",
  "organization.members.view",
  "organization.members.invite",
  "organization.members.manage",
  "organization.roles.view",
  "organization.roles.assign",
  "organization.audit.view",
  // EVENTS
  "events.view",
  "events.create",
  "events.update",
  "events.delete",
  "events.publish",
  "events.manage",
  // FINANCE
  "finance.view",
  "finance.manage",
  "finance.reports.view",
  "finance.refunds.manage",
  "finance.payouts.manage",
  // TICKETS
  "tickets.view",
  "tickets.create",
  "tickets.manage",
  "tickets.sales.view",
  "tickets.refunds.manage",
  "tickets.checkin.manage",
  // MARKETPLACE
  "marketplace.view",
  "marketplace.manage",
  "marketplace.providers.manage",
  "marketplace.orders.manage",
  // CRM
  "crm.view",
  "crm.leads.view",
  "crm.leads.manage",
  "crm.contacts.manage",
  // PRODUCTION, TEAMS & MARKETING
  "production.view",
  "production.manage",
  "teams.view",
  "teams.manage",
  "marketing.view",
  "marketing.manage",
  // PRIVACY (SELF)
  "privacy.request.create",
  "privacy.request.read.own",
] as const;

export type PermissionCode = (typeof PERMISSIONS)[number];

const PLATFORM_ONLY_PERMISSIONS: ReadonlySet<PermissionCode> = new Set([
  "platform.dashboard.view",
  "platform.organizations.view",
  "platform.organizations.manage",
  "platform.users.view",
  "platform.users.manage",
  "platform.settings.manage",
  "platform.audit.view",
  "platform.finance.view",
  "platform.commercial.manage",
  "platform.admins.manage",
  "platform.privacy.manage",
]);

const ALL_NON_PLATFORM_PERMISSIONS: readonly PermissionCode[] = PERMISSIONS.filter(
  (p) => !PLATFORM_ONLY_PERMISSIONS.has(p),
);

const ALL_PLATFORM_AND_CRM_PERMISSIONS: readonly PermissionCode[] = PERMISSIONS.filter(
  (p) => PLATFORM_ONLY_PERMISSIONS.has(p) || p.startsWith("crm."),
);

/**
 * Matriz RBAC negada por padrão, espelhando `public.role_permissions` (Migration B).
 * Papéis organizacionais nunca concedem permissões globais de plataforma.
 */
export const ROLE_PERMISSION_MATRIX: Record<RoleCode, readonly PermissionCode[]> = {
  platform_super_admin: ALL_PLATFORM_AND_CRM_PERMISSIONS,
  platform_administrator: [
    "platform.dashboard.view",
    "platform.organizations.view",
    "platform.organizations.manage",
    "platform.users.view",
    "platform.users.manage",
    "platform.settings.manage",
    "platform.audit.view",
    "platform.privacy.manage",
  ],
  platform_support: [
    "platform.dashboard.view",
    "platform.organizations.view",
    "platform.users.view",
    "platform.audit.view",
    "platform.privacy.manage",
  ],
  platform_finance: [
    "platform.dashboard.view",
    "platform.organizations.view",
    "platform.finance.view",
    "platform.audit.view",
  ],
  platform_commercial: [
    "platform.dashboard.view",
    "platform.organizations.view",
    "platform.commercial.manage",
    "crm.view",
    "crm.leads.view",
    "crm.leads.manage",
    "crm.contacts.manage",
  ],
  platform_auditor: [
    "platform.dashboard.view",
    "platform.organizations.view",
    "platform.users.view",
    "platform.audit.view",
    "platform.finance.view",
  ],
  organization_owner: ALL_NON_PLATFORM_PERMISSIONS,
  organization_administrator: [
    "organization.view",
    "organization.update",
    "organization.members.view",
    "organization.members.invite",
    "organization.members.manage",
    "organization.roles.view",
    "organization.roles.assign",
    "organization.audit.view",
    "events.view",
    "events.create",
    "events.update",
    "events.delete",
    "events.publish",
    "events.manage",
    "finance.view",
    "finance.reports.view",
    "tickets.view",
    "tickets.create",
    "tickets.manage",
    "tickets.sales.view",
    "tickets.checkin.manage",
    "marketplace.view",
    "marketplace.manage",
    "crm.view",
    "crm.leads.view",
    "crm.leads.manage",
    "crm.contacts.manage",
    "production.view",
    "production.manage",
    "teams.view",
    "teams.manage",
    "marketing.view",
    "marketing.manage",
    "privacy.request.create",
    "privacy.request.read.own",
  ],
  financial_manager: [
    "organization.view",
    "events.view",
    "finance.view",
    "finance.manage",
    "finance.reports.view",
    "finance.refunds.manage",
    "finance.payouts.manage",
    "tickets.sales.view",
    "tickets.refunds.manage",
    "privacy.request.create",
    "privacy.request.read.own",
  ],
  commercial_manager: [
    "organization.view",
    "events.view",
    "crm.view",
    "crm.leads.view",
    "crm.leads.manage",
    "crm.contacts.manage",
    "marketplace.view",
    "marketing.view",
    "privacy.request.create",
    "privacy.request.read.own",
  ],
  event_manager: [
    "organization.view",
    "organization.members.view",
    "events.view",
    "events.create",
    "events.update",
    "events.publish",
    "events.manage",
    "tickets.view",
    "tickets.checkin.manage",
    "production.view",
    "production.manage",
    "teams.view",
    "teams.manage",
    "marketing.view",
    "privacy.request.create",
    "privacy.request.read.own",
  ],
  event_coordinator: [
    "organization.view",
    "events.view",
    "events.update",
    "production.view",
    "production.manage",
    "teams.view",
    "teams.manage",
    "tickets.checkin.manage",
    "privacy.request.create",
    "privacy.request.read.own",
  ],
  production_manager: [
    "organization.view",
    "events.view",
    "production.view",
    "production.manage",
    "teams.view",
    "marketplace.view",
    "privacy.request.create",
    "privacy.request.read.own",
  ],
  ticket_manager: [
    "organization.view",
    "events.view",
    "tickets.view",
    "tickets.create",
    "tickets.manage",
    "tickets.sales.view",
    "tickets.refunds.manage",
    "tickets.checkin.manage",
    "privacy.request.create",
    "privacy.request.read.own",
  ],
  marketing_manager: [
    "organization.view",
    "events.view",
    "marketing.view",
    "marketing.manage",
    "crm.view",
    "crm.leads.view",
    "privacy.request.create",
    "privacy.request.read.own",
  ],
  team_manager: [
    "organization.view",
    "organization.members.view",
    "events.view",
    "teams.view",
    "teams.manage",
    "tickets.checkin.manage",
    "privacy.request.create",
    "privacy.request.read.own",
  ],
  supplier_manager: [
    "organization.view",
    "events.view",
    "marketplace.view",
    "marketplace.manage",
    "marketplace.providers.manage",
    "marketplace.orders.manage",
    "privacy.request.create",
    "privacy.request.read.own",
  ],
  collaborator: [
    "organization.view",
    "events.view",
    "tickets.checkin.manage",
    "privacy.request.create",
    "privacy.request.read.own",
  ],
  participant: ["privacy.request.create", "privacy.request.read.own"],
};

export interface AuthorizationSubject {
  userId: string;
  platformRoles: readonly PlatformRoleCode[];
  organizationRoles: Record<string, readonly OrgRoleCode[]>;
}

/**
 * Avalia permissão de forma explícita e negada por padrão.
 * - Permissões globais (`platform.*`) exigem papel em `platformRoles` (papéis de org nunca escalam).
 * - Permissões `privacy.request.create` / `privacy.request.read.own` exigem usuário autenticado.
 * - Permissões organizacionais exigem vínculo ativo com papel compatível na organização alvo.
 */
export function hasPermission(
  subject: AuthorizationSubject,
  permission: PermissionCode,
  targetOrganizationId?: string,
): boolean {
  if (!subject.userId) {
    return false;
  }

  if (PLATFORM_ONLY_PERMISSIONS.has(permission)) {
    return subject.platformRoles.some(
      (role) =>
        ROLE_CATALOG[role].scope === "platform" &&
        ROLE_PERMISSION_MATRIX[role].includes(permission),
    );
  }

  if (permission === "privacy.request.create" || permission === "privacy.request.read.own") {
    return true;
  }

  if (!targetOrganizationId) {
    return subject.platformRoles.some(
      (role) =>
        ROLE_CATALOG[role].scope === "platform" &&
        ROLE_PERMISSION_MATRIX[role].includes(permission),
    );
  }

  const roles = subject.organizationRoles[targetOrganizationId] ?? [];
  return roles.some(
    (role) =>
      ROLE_CATALOG[role].scope !== "platform" && ROLE_PERMISSION_MATRIX[role].includes(permission),
  );
}

/**
 * Impede delegação de papéis globais (`platform_*`), `organization_owner` e `participant`
 * por administradores organizacionais, e exige permissão explícita `organization.members.invite`.
 */
export function canDelegateRole(
  subject: AuthorizationSubject,
  organizationId: string,
  roleToGrant: RoleCode,
): boolean {
  if (!hasPermission(subject, "organization.members.invite", organizationId)) {
    return false;
  }
  const roleMeta = ROLE_CATALOG[roleToGrant];
  if (roleMeta.scope === "platform" || !roleMeta.delegableByOrgManager) {
    return false;
  }
  // Administrador organizacional não pode conceder papel superior ao seu próprio escopo
  const actorRoles = subject.organizationRoles[organizationId] ?? [];
  if (actorRoles.includes("organization_owner")) {
    return true;
  }
  return actorRoles.includes("organization_administrator");
}

export const delegableRoleSchema = z
  .enum(ROLE_CODES)
  .refine(
    (role) => ROLE_CATALOG[role].scope !== "platform" && ROLE_CATALOG[role].delegableByOrgManager,
    {
      message: "Este perfil não pode ser concedido por convite organizacional.",
    },
  );

export const createInvitationSchema = z.object({
  organizationId: z.uuid(),
  email: z.string().trim().toLowerCase().email("Informe um e-mail válido."),
  roles: z.array(delegableRoleSchema).min(1, "Selecione pelo menos um perfil delegável."),
  expiresInDays: z.number().int().min(1).max(30).default(7),
});

export const acceptInvitationSchema = z.object({
  token: z.string().trim().min(32, "Token de convite inválido.").max(256),
});

export const crmLeadSchema = z.object({
  name: z.string().trim().min(2, "Informe seu nome.").max(120),
  email: z.string().trim().toLowerCase().email("Informe um e-mail válido."),
  phone: z.string().trim().max(40).optional(),
  company: z.string().trim().max(120).optional(),
  eventType: z.string().trim().max(80).optional(),
  estimatedParticipants: z.number().int().positive().max(10_000_000).optional(),
  need: z.string().trim().min(10, "Descreva brevemente sua necessidade.").max(2000),
  privacyNoticeVersion: z.string().trim().min(1).max(40),
});

export const privacyRequestSchema = z
  .object({
    requestType: z.enum(["access", "correction", "export", "deletion"]),
    notes: z.string().trim().max(1000).optional(),
  })
  .strict();
