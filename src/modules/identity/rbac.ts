import { z } from "zod";

export const ROLE_CODES = [
  "master_administrator",
  "organization_owner",
  "organization_administrator",
  "event_manager",
  "financial_operator",
  "collaborator",
  "supplier",
  "service_provider",
  "photographer",
  "sponsor",
  "participant",
] as const;

export type RoleCode = (typeof ROLE_CODES)[number];
export type RoleScope = "platform" | "organization" | "event" | "self";

export const ROLE_CATALOG: Record<
  RoleCode,
  { scope: RoleScope; description: string; delegableByOrgManager: boolean }
> = {
  master_administrator: {
    scope: "platform",
    description: "Administrador global da plataforma EVORA",
    delegableByOrgManager: false,
  },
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
  event_manager: {
    scope: "event",
    description: "Gestor de eventos atribuídos",
    delegableByOrgManager: true,
  },
  financial_operator: {
    scope: "organization",
    description: "Operador financeiro da organização",
    delegableByOrgManager: true,
  },
  collaborator: {
    scope: "event",
    description: "Colaborador com tarefas e check-in atribuídos",
    delegableByOrgManager: true,
  },
  supplier: {
    scope: "event",
    description: "Fornecedor com vínculo restrito",
    delegableByOrgManager: true,
  },
  service_provider: {
    scope: "event",
    description: "Prestador de serviços com vínculo restrito",
    delegableByOrgManager: true,
  },
  photographer: {
    scope: "event",
    description: "Fotógrafo com vínculo restrito",
    delegableByOrgManager: true,
  },
  sponsor: {
    scope: "event",
    description: "Patrocinador com acesso às próprias entregas",
    delegableByOrgManager: true,
  },
  participant: {
    scope: "self",
    description: "Participante com acesso aos próprios ingressos e dados",
    delegableByOrgManager: false,
  },
};

export const PHASE_1_PERMISSIONS = [
  "organization.read",
  "organization.update",
  "member.read",
  "member.invite",
  "member.revoke",
  "audit.read.organization",
  "audit.read.platform",
  "platform.admin.manage",
  "platform.organizations.read",
  "crm.leads.read",
  "crm.leads.update",
  "privacy.request.create",
  "privacy.request.read.own",
  "privacy.request.manage",
] as const;

export type Phase1Permission = (typeof PHASE_1_PERMISSIONS)[number];

/**
 * Matriz RBAC negada por padrão da Fase 1.
 * Papéis organizacionais nunca concedem permissões globais de plataforma.
 */
export const ROLE_PERMISSION_MATRIX: Record<RoleCode, readonly Phase1Permission[]> = {
  master_administrator: [
    "audit.read.platform",
    "platform.admin.manage",
    "platform.organizations.read",
    "crm.leads.read",
    "crm.leads.update",
    "privacy.request.manage",
  ],
  organization_owner: [
    "organization.read",
    "organization.update",
    "member.read",
    "member.invite",
    "member.revoke",
    "audit.read.organization",
    "privacy.request.create",
    "privacy.request.read.own",
  ],
  organization_administrator: [
    "organization.read",
    "organization.update",
    "member.read",
    "member.invite",
    "member.revoke",
    "audit.read.organization",
    "privacy.request.create",
    "privacy.request.read.own",
  ],
  event_manager: [
    "organization.read",
    "member.read",
    "privacy.request.create",
    "privacy.request.read.own",
  ],
  financial_operator: [
    "organization.read",
    "member.read",
    "privacy.request.create",
    "privacy.request.read.own",
  ],
  collaborator: ["organization.read", "privacy.request.create", "privacy.request.read.own"],
  supplier: ["privacy.request.create", "privacy.request.read.own"],
  service_provider: ["privacy.request.create", "privacy.request.read.own"],
  photographer: ["privacy.request.create", "privacy.request.read.own"],
  sponsor: ["privacy.request.create", "privacy.request.read.own"],
  participant: ["privacy.request.create", "privacy.request.read.own"],
};

export interface AuthorizationSubject {
  userId: string;
  isPlatformAdmin: boolean;
  organizationRoles: Record<string, readonly RoleCode[]>;
}

const PLATFORM_ONLY_PERMISSIONS: ReadonlySet<Phase1Permission> = new Set([
  "audit.read.platform",
  "platform.admin.manage",
  "platform.organizations.read",
  "crm.leads.read",
  "crm.leads.update",
  "privacy.request.manage",
]);

/**
 * Avalia permissão de forma explícita e negada por padrão.
 * - Permissões globais exigem `isPlatformAdmin === true` (papéis de organização nunca escalam).
 * - Permissões organizacionais exigem vínculo na organização alvo.
 */
export function hasPermission(
  subject: AuthorizationSubject,
  permission: Phase1Permission,
  targetOrganizationId?: string,
): boolean {
  if (PLATFORM_ONLY_PERMISSIONS.has(permission)) {
    return (
      subject.isPlatformAdmin && ROLE_PERMISSION_MATRIX.master_administrator.includes(permission)
    );
  }

  if (permission === "privacy.request.create" || permission === "privacy.request.read.own") {
    return Boolean(subject.userId);
  }

  if (!targetOrganizationId) {
    return false;
  }

  const roles = subject.organizationRoles[targetOrganizationId] ?? [];
  return roles.some(
    (role) => role !== "master_administrator" && ROLE_PERMISSION_MATRIX[role].includes(permission),
  );
}

/**
 * Impede delegação de `master_administrator`, `organization_owner` e `participant` via convite organizacional.
 */
export function canDelegateRole(
  subject: AuthorizationSubject,
  organizationId: string,
  roleToGrant: RoleCode,
): boolean {
  if (!hasPermission(subject, "member.invite", organizationId)) {
    return false;
  }
  return ROLE_CATALOG[roleToGrant].delegableByOrgManager;
}

export const delegableRoleSchema = z
  .enum(ROLE_CODES)
  .refine((role) => ROLE_CATALOG[role].delegableByOrgManager, {
    message: "Este perfil não pode ser concedido por convite organizacional.",
  });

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

export const privacyRequestSchema = z.object({
  requestType: z.enum(["export", "deletion", "correction"]),
  notes: z.string().trim().max(1000).optional(),
});
