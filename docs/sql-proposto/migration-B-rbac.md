# Migration B — RBAC Enterprise (SQL Proposto — NÃO Aplicado)

> **Status:** Proposta revisada e endurecida (Fase 1.1) para aplicação via Lovable no banco de **homologação** (`tjzdryjssynpxtxnsdcw`). Não executar manualmente.

---

## 1. Objetivo
Implementar o catálogo RBAC definitivo (**6 papéis globais + 13 papéis organizacionais + 52 permissões estáveis**), corrigindo **S6, P1, P2, P4, P5, P6, P7 e P11**:
- **P1:** Substituir `= ANY(public.current_organization_ids())` por `IN (SELECT public.current_organization_ids())`.
- **P2 / P5:** Centralizar autorização em `member_roles` + `role_permissions` e manter ponte unidirecional explícita e transacional (`sync_legacy_user_role`) para `user_roles`.
- **P7:** Trigger `validate_member_role_scope()` impede papéis `platform` ou `self` em `member_roles`.
- **Hardening Fase 1.1:** `can_manage_organization(uuid)` passa a exigir `o.status = 'active'` e `create_organization()` garante criação atômica de organização, membro, papel RBAC, legado e auditoria.

## 2. Pré-requisitos
- **Migration 0** e **Migration A** aplicadas.

## 3. Dependências
- `public.profiles`, `public.organizations`, `public.organization_members`, `public.user_roles`, `public.audit_logs`, `public.current_organization_ids()`.

## 4. SQL Completo

```sql
-- ============================================================================
-- MIGRATION B: RBAC ENTERPRISE (REVISÃO FASE 1.1)
-- Ambiente alvo: tjzdryjssynpxtxnsdcw (Homologação)
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 4.1 Tabelas do catálogo RBAC
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  scope text NOT NULL CHECK (scope IN ('platform', 'organization', 'event', 'self')),
  description text NOT NULL,
  delegable_by_org_manager boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.permissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  domain text NOT NULL,
  description text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.role_permissions (
  role_id uuid NOT NULL REFERENCES public.roles(id) ON DELETE CASCADE,
  permission_id uuid NOT NULL REFERENCES public.permissions(id) ON DELETE CASCADE,
  PRIMARY KEY (role_id, permission_id)
);

CREATE TABLE IF NOT EXISTS public.member_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  member_id uuid NOT NULL REFERENCES public.organization_members(id) ON DELETE CASCADE,
  role_id uuid NOT NULL REFERENCES public.roles(id) ON DELETE RESTRICT,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (member_id, role_id)
);

CREATE INDEX IF NOT EXISTS member_roles_member_idx ON public.member_roles (member_id);
CREATE INDEX IF NOT EXISTS member_roles_role_idx ON public.member_roles (role_id);

-- ----------------------------------------------------------------------------
-- 4.2 Validação de escopo de papel em member_roles (P7)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.validate_member_role_scope()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_scope text;
BEGIN
  SELECT r.scope INTO v_scope
  FROM public.roles r
  WHERE r.id = NEW.role_id;

  IF v_scope IS NULL THEN
    RAISE EXCEPTION 'invalid_role: papel não encontrado.';
  END IF;

  IF v_scope NOT IN ('organization', 'event') THEN
    RAISE EXCEPTION 'invalid_role_scope: papel de escopo % não pode ser atribuído a member_roles.', v_scope;
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.validate_member_role_scope() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_validate_member_role_scope ON public.member_roles;
CREATE TRIGGER trg_validate_member_role_scope
  BEFORE INSERT OR UPDATE ON public.member_roles
  FOR EACH ROW
  EXECUTE FUNCTION public.validate_member_role_scope();

-- ----------------------------------------------------------------------------
-- 4.3 RLS e Grants mínimos (P1, P6)
-- ----------------------------------------------------------------------------
ALTER TABLE public.roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.role_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.member_roles ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE
  public.roles,
  public.permissions,
  public.role_permissions,
  public.member_roles
FROM PUBLIC, anon, authenticated;

GRANT SELECT ON TABLE
  public.roles,
  public.permissions,
  public.role_permissions,
  public.member_roles
TO authenticated;

GRANT ALL ON TABLE
  public.roles,
  public.permissions,
  public.role_permissions,
  public.member_roles
TO service_role;

DROP POLICY IF EXISTS "roles_read_authenticated" ON public.roles;
CREATE POLICY "roles_read_authenticated" ON public.roles
  FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "permissions_read_authenticated" ON public.permissions;
CREATE POLICY "permissions_read_authenticated" ON public.permissions
  FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "role_permissions_read_authenticated" ON public.role_permissions;
CREATE POLICY "role_permissions_read_authenticated" ON public.role_permissions
  FOR SELECT TO authenticated USING (true);

-- P1: current_organization_ids() retorna SETOF uuid -> usar IN (SELECT ...)
DROP POLICY IF EXISTS "member_roles_read_same_org" ON public.member_roles;
CREATE POLICY "member_roles_read_same_org" ON public.member_roles
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.organization_members om
      WHERE om.id = member_roles.member_id
        AND om.active = true
        AND om.organization_id IN (SELECT public.current_organization_ids())
    )
  );

-- ----------------------------------------------------------------------------
-- 4.4 Seeds idempotentes: 6 papéis globais + 13 papéis organizacionais
-- ----------------------------------------------------------------------------
INSERT INTO public.roles (code, scope, description, delegable_by_org_manager) VALUES
  ('platform_super_admin', 'platform', 'Superadministrador global da plataforma EVORA', false),
  ('platform_administrator', 'platform', 'Administrador operacional global da plataforma EVORA', false),
  ('platform_support', 'platform', 'Suporte técnico e atendimento da plataforma EVORA', false),
  ('platform_finance', 'platform', 'Equipe financeira global da plataforma EVORA', false),
  ('platform_commercial', 'platform', 'Equipe comercial global da plataforma EVORA', false),
  ('platform_auditor', 'platform', 'Auditor de conformidade e segurança da plataforma EVORA', false),
  ('organization_owner', 'organization', 'Proprietário da organização', false),
  ('organization_administrator', 'organization', 'Administrador da organização', true),
  ('financial_manager', 'organization', 'Gestor financeiro da organização', true),
  ('commercial_manager', 'organization', 'Gestor comercial e CRM da organização', true),
  ('event_manager', 'event', 'Gestor completo de eventos atribuídos', true),
  ('event_coordinator', 'event', 'Coordenador operacional de eventos atribuídos', true),
  ('production_manager', 'event', 'Gestor de produção executiva de eventos', true),
  ('ticket_manager', 'event', 'Gestor de ingressos, lotes e check-in', true),
  ('marketing_manager', 'event', 'Gestor de marketing e divulgação', true),
  ('team_manager', 'event', 'Gestor de equipes e escalas', true),
  ('supplier_manager', 'event', 'Gestor de fornecedores e marketplace', true),
  ('collaborator', 'event', 'Colaborador operacional de evento', true),
  ('participant', 'self', 'Participante com acesso aos próprios ingressos e dados', false)
ON CONFLICT (code) DO UPDATE
  SET scope = EXCLUDED.scope,
      description = EXCLUDED.description,
      delegable_by_org_manager = EXCLUDED.delegable_by_org_manager;

-- ----------------------------------------------------------------------------
-- 4.5 Seeds idempotentes: Catálogo de 52 permissões estáveis
-- ----------------------------------------------------------------------------
INSERT INTO public.permissions (code, domain, description) VALUES
  ('platform.dashboard.view', 'platform', 'Visualizar painel executivo global'),
  ('platform.organizations.view', 'platform', 'Consultar metadados globais de organizações'),
  ('platform.organizations.manage', 'platform', 'Gerir status de organizações na plataforma'),
  ('platform.users.view', 'platform', 'Consultar contas e perfis em suporte/auditoria'),
  ('platform.users.manage', 'platform', 'Gerir bloqueios/estados de usuários da plataforma'),
  ('platform.settings.manage', 'platform', 'Alterar configurações globais da plataforma'),
  ('platform.audit.view', 'platform', 'Consultar auditoria global da plataforma'),
  ('platform.finance.view', 'platform', 'Consultar visão financeira consolidada da plataforma'),
  ('platform.commercial.manage', 'platform', 'Gerir operação comercial global da plataforma'),
  ('platform.admins.manage', 'platform', 'Conceder ou revogar administradores globais'),
  ('platform.privacy.manage', 'platform', 'Analisar e concluir solicitações LGPD'),
  ('organization.view', 'organization', 'Consultar dados da organização ativa'),
  ('organization.update', 'organization', 'Alterar dados cadastrais da organização'),
  ('organization.members.view', 'organization', 'Listar membros da organização'),
  ('organization.members.invite', 'organization', 'Emitir e revogar convites delegáveis'),
  ('organization.members.manage', 'organization', 'Ativar, desativar ou remover membros'),
  ('organization.roles.view', 'organization', 'Consultar papéis atribuídos na organização'),
  ('organization.roles.assign', 'organization', 'Atribuir ou revogar papéis delegáveis'),
  ('organization.audit.view', 'organization', 'Consultar auditoria da própria organização'),
  ('events.view', 'events', 'Visualizar eventos da organização'),
  ('events.create', 'events', 'Criar novos eventos'),
  ('events.update', 'events', 'Editar dados e programação de eventos'),
  ('events.delete', 'events', 'Excluir ou arquivar eventos'),
  ('events.publish', 'events', 'Publicar ou despublicar eventos'),
  ('events.manage', 'events', 'Gestão administrativa completa de eventos'),
  ('finance.view', 'finance', 'Visualizar lançamentos e orçamentos'),
  ('finance.manage', 'finance', 'Gerir contas, categorias e lançamentos financeiros'),
  ('finance.reports.view', 'finance', 'Visualizar e exportar relatórios financeiros'),
  ('finance.refunds.manage', 'finance', 'Aprovar e processar reembolsos financeiros'),
  ('finance.payouts.manage', 'finance', 'Gerir repasses financeiros'),
  ('tickets.view', 'tickets', 'Visualizar tipos, lotes e ingressos'),
  ('tickets.create', 'tickets', 'Criar lotes e categorias de ingressos'),
  ('tickets.manage', 'tickets', 'Alterar configurações e regras de ingressos'),
  ('tickets.sales.view', 'tickets', 'Consultar vendas e pedidos de ingressos'),
  ('tickets.refunds.manage', 'tickets', 'Gerir solicitações de reembolso de ingressos'),
  ('tickets.checkin.manage', 'tickets', 'Operar check-in e credenciamento'),
  ('marketplace.view', 'marketplace', 'Consultar catálogo e fornecedores'),
  ('marketplace.manage', 'marketplace', 'Gerir contratações e serviços do marketplace'),
  ('marketplace.providers.manage', 'marketplace', 'Gerir cadastro e aprovação de fornecedores'),
  ('marketplace.orders.manage', 'marketplace', 'Gerir pedidos e propostas de fornecedores'),
  ('crm.view', 'crm', 'Visualizar pipeline comercial'),
  ('crm.leads.view', 'crm', 'Consultar leads comerciais'),
  ('crm.leads.manage', 'crm', 'Qualificar e atualizar status de leads'),
  ('crm.contacts.manage', 'crm', 'Gerir contatos e histórico comercial'),
  ('production.view', 'production', 'Visualizar cronogramas e demandas de produção'),
  ('production.manage', 'production', 'Gerir execução e entregas de produção'),
  ('teams.view', 'teams', 'Visualizar equipes e escalas'),
  ('teams.manage', 'teams', 'Gerir escalas e atribuições de equipe'),
  ('marketing.view', 'marketing', 'Visualizar campanhas e métricas de divulgação'),
  ('marketing.manage', 'marketing', 'Gerir campanhas e ativos de marketing'),
  ('privacy.request.create', 'privacy', 'Abrir solicitação LGPD do próprio titular'),
  ('privacy.request.read.own', 'privacy', 'Consultar próprias solicitações LGPD')
ON CONFLICT (code) DO UPDATE
  SET domain = EXCLUDED.domain,
      description = EXCLUDED.description;

-- ----------------------------------------------------------------------------
-- 4.6 Mapeamento papel -> permissão (idempotente)
-- ----------------------------------------------------------------------------
INSERT INTO public.role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM public.roles r
JOIN public.permissions p ON p.domain IN ('platform', 'crm')
WHERE r.code = 'platform_super_admin'
ON CONFLICT (role_id, permission_id) DO NOTHING;

INSERT INTO public.role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM (VALUES
  ('platform_administrator', 'platform.dashboard.view'),
  ('platform_administrator', 'platform.organizations.view'),
  ('platform_administrator', 'platform.organizations.manage'),
  ('platform_administrator', 'platform.users.view'),
  ('platform_administrator', 'platform.users.manage'),
  ('platform_administrator', 'platform.settings.manage'),
  ('platform_administrator', 'platform.audit.view'),
  ('platform_administrator', 'platform.privacy.manage'),
  ('platform_support', 'platform.dashboard.view'),
  ('platform_support', 'platform.organizations.view'),
  ('platform_support', 'platform.users.view'),
  ('platform_support', 'platform.audit.view'),
  ('platform_support', 'platform.privacy.manage'),
  ('platform_finance', 'platform.dashboard.view'),
  ('platform_finance', 'platform.organizations.view'),
  ('platform_finance', 'platform.finance.view'),
  ('platform_finance', 'platform.audit.view'),
  ('platform_commercial', 'platform.dashboard.view'),
  ('platform_commercial', 'platform.organizations.view'),
  ('platform_commercial', 'platform.commercial.manage'),
  ('platform_commercial', 'crm.view'),
  ('platform_commercial', 'crm.leads.view'),
  ('platform_commercial', 'crm.leads.manage'),
  ('platform_commercial', 'crm.contacts.manage'),
  ('platform_auditor', 'platform.dashboard.view'),
  ('platform_auditor', 'platform.organizations.view'),
  ('platform_auditor', 'platform.users.view'),
  ('platform_auditor', 'platform.audit.view'),
  ('platform_auditor', 'platform.finance.view'),
  ('organization_administrator', 'organization.view'),
  ('organization_administrator', 'organization.update'),
  ('organization_administrator', 'organization.members.view'),
  ('organization_administrator', 'organization.members.invite'),
  ('organization_administrator', 'organization.members.manage'),
  ('organization_administrator', 'organization.roles.view'),
  ('organization_administrator', 'organization.roles.assign'),
  ('organization_administrator', 'organization.audit.view'),
  ('organization_administrator', 'events.view'),
  ('organization_administrator', 'events.create'),
  ('organization_administrator', 'events.update'),
  ('organization_administrator', 'events.delete'),
  ('organization_administrator', 'events.publish'),
  ('organization_administrator', 'events.manage'),
  ('organization_administrator', 'finance.view'),
  ('organization_administrator', 'finance.reports.view'),
  ('organization_administrator', 'tickets.view'),
  ('organization_administrator', 'tickets.create'),
  ('organization_administrator', 'tickets.manage'),
  ('organization_administrator', 'tickets.sales.view'),
  ('organization_administrator', 'tickets.checkin.manage'),
  ('organization_administrator', 'marketplace.view'),
  ('organization_administrator', 'marketplace.manage'),
  ('organization_administrator', 'crm.view'),
  ('organization_administrator', 'crm.leads.view'),
  ('organization_administrator', 'crm.leads.manage'),
  ('organization_administrator', 'crm.contacts.manage'),
  ('organization_administrator', 'production.view'),
  ('organization_administrator', 'production.manage'),
  ('organization_administrator', 'teams.view'),
  ('organization_administrator', 'teams.manage'),
  ('organization_administrator', 'marketing.view'),
  ('organization_administrator', 'marketing.manage'),
  ('organization_administrator', 'privacy.request.create'),
  ('organization_administrator', 'privacy.request.read.own'),
  ('financial_manager', 'organization.view'),
  ('financial_manager', 'events.view'),
  ('financial_manager', 'finance.view'),
  ('financial_manager', 'finance.manage'),
  ('financial_manager', 'finance.reports.view'),
  ('financial_manager', 'finance.refunds.manage'),
  ('financial_manager', 'finance.payouts.manage'),
  ('financial_manager', 'tickets.sales.view'),
  ('financial_manager', 'tickets.refunds.manage'),
  ('financial_manager', 'privacy.request.create'),
  ('financial_manager', 'privacy.request.read.own'),
  ('commercial_manager', 'organization.view'),
  ('commercial_manager', 'events.view'),
  ('commercial_manager', 'crm.view'),
  ('commercial_manager', 'crm.leads.view'),
  ('commercial_manager', 'crm.leads.manage'),
  ('commercial_manager', 'crm.contacts.manage'),
  ('commercial_manager', 'marketplace.view'),
  ('commercial_manager', 'marketing.view'),
  ('commercial_manager', 'privacy.request.create'),
  ('commercial_manager', 'privacy.request.read.own'),
  ('event_manager', 'organization.view'),
  ('event_manager', 'organization.members.view'),
  ('event_manager', 'events.view'),
  ('event_manager', 'events.create'),
  ('event_manager', 'events.update'),
  ('event_manager', 'events.publish'),
  ('event_manager', 'events.manage'),
  ('event_manager', 'tickets.view'),
  ('event_manager', 'tickets.checkin.manage'),
  ('event_manager', 'production.view'),
  ('event_manager', 'production.manage'),
  ('event_manager', 'teams.view'),
  ('event_manager', 'teams.manage'),
  ('event_manager', 'marketing.view'),
  ('event_manager', 'privacy.request.create'),
  ('event_manager', 'privacy.request.read.own'),
  ('event_coordinator', 'organization.view'),
  ('event_coordinator', 'events.view'),
  ('event_coordinator', 'events.update'),
  ('event_coordinator', 'production.view'),
  ('event_coordinator', 'production.manage'),
  ('event_coordinator', 'teams.view'),
  ('event_coordinator', 'teams.manage'),
  ('event_coordinator', 'tickets.checkin.manage'),
  ('event_coordinator', 'privacy.request.create'),
  ('event_coordinator', 'privacy.request.read.own'),
  ('production_manager', 'organization.view'),
  ('production_manager', 'events.view'),
  ('production_manager', 'production.view'),
  ('production_manager', 'production.manage'),
  ('production_manager', 'teams.view'),
  ('production_manager', 'marketplace.view'),
  ('production_manager', 'privacy.request.create'),
  ('production_manager', 'privacy.request.read.own'),
  ('ticket_manager', 'organization.view'),
  ('ticket_manager', 'events.view'),
  ('ticket_manager', 'tickets.view'),
  ('ticket_manager', 'tickets.create'),
  ('ticket_manager', 'tickets.manage'),
  ('ticket_manager', 'tickets.sales.view'),
  ('ticket_manager', 'tickets.refunds.manage'),
  ('ticket_manager', 'tickets.checkin.manage'),
  ('ticket_manager', 'privacy.request.create'),
  ('ticket_manager', 'privacy.request.read.own'),
  ('marketing_manager', 'organization.view'),
  ('marketing_manager', 'events.view'),
  ('marketing_manager', 'marketing.view'),
  ('marketing_manager', 'marketing.manage'),
  ('marketing_manager', 'crm.view'),
  ('marketing_manager', 'crm.leads.view'),
  ('marketing_manager', 'privacy.request.create'),
  ('marketing_manager', 'privacy.request.read.own'),
  ('team_manager', 'organization.view'),
  ('team_manager', 'organization.members.view'),
  ('team_manager', 'events.view'),
  ('team_manager', 'teams.view'),
  ('team_manager', 'teams.manage'),
  ('team_manager', 'tickets.checkin.manage'),
  ('team_manager', 'privacy.request.create'),
  ('team_manager', 'privacy.request.read.own'),
  ('supplier_manager', 'organization.view'),
  ('supplier_manager', 'events.view'),
  ('supplier_manager', 'marketplace.view'),
  ('supplier_manager', 'marketplace.manage'),
  ('supplier_manager', 'marketplace.providers.manage'),
  ('supplier_manager', 'marketplace.orders.manage'),
  ('supplier_manager', 'privacy.request.create'),
  ('supplier_manager', 'privacy.request.read.own'),
  ('collaborator', 'organization.view'),
  ('collaborator', 'events.view'),
  ('collaborator', 'tickets.checkin.manage'),
  ('collaborator', 'privacy.request.create'),
  ('collaborator', 'privacy.request.read.own'),
  ('participant', 'privacy.request.create'),
  ('participant', 'privacy.request.read.own')
) AS m(role_code, perm_code)
JOIN public.roles r ON r.code = m.role_code
JOIN public.permissions p ON p.code = m.perm_code
ON CONFLICT (role_id, permission_id) DO NOTHING;

INSERT INTO public.role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM public.roles r
JOIN public.permissions p ON p.domain <> 'platform'
WHERE r.code = 'organization_owner'
ON CONFLICT (role_id, permission_id) DO NOTHING;

-- ----------------------------------------------------------------------------
-- 4.7 Ponte unidirecional controlada member_roles -> user_roles (P2 / P5)
-- Pré-condição: chamador deve manter lock na linha do membro (FOR UPDATE).
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.sync_legacy_user_role(p_org_id uuid, p_user_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_legacy_role public.organization_role;
BEGIN
  SELECT
    CASE
      WHEN bool_or(r.code = 'organization_owner') THEN 'owner'::public.organization_role
      WHEN bool_or(r.code = 'organization_administrator') THEN 'administrator'::public.organization_role
      WHEN count(r.id) > 0 THEN 'collaborator'::public.organization_role
      ELSE NULL
    END
  INTO v_legacy_role
  FROM public.organization_members om
  JOIN public.member_roles mr ON mr.member_id = om.id
  JOIN public.roles r ON r.id = mr.role_id
  WHERE om.organization_id = p_org_id
    AND om.user_id = p_user_id
    AND om.active = true;

  DELETE FROM public.user_roles
  WHERE organization_id = p_org_id AND user_id = p_user_id;

  IF v_legacy_role IS NOT NULL THEN
    INSERT INTO public.user_roles (organization_id, user_id, role)
    VALUES (p_org_id, p_user_id, v_legacy_role);
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.sync_legacy_user_role(uuid, uuid) FROM PUBLIC, anon, authenticated;

-- Backfill idempotente de user_roles -> member_roles
INSERT INTO public.member_roles (member_id, role_id)
SELECT om.id, r.id
FROM public.user_roles ur
JOIN public.organization_members om
  ON om.organization_id = ur.organization_id
 AND om.user_id = ur.user_id
 AND om.active = true
JOIN public.roles r
  ON r.code = CASE ur.role::text
    WHEN 'owner' THEN 'organization_owner'
    WHEN 'administrator' THEN 'organization_administrator'
    ELSE 'collaborator'
  END
ON CONFLICT (member_id, role_id) DO NOTHING;

-- ----------------------------------------------------------------------------
-- 4.8 can_manage_organization() e create_organization() transacionais (P4, P5)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.can_manage_organization(org uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.organizations o
    JOIN public.organization_members om ON om.organization_id = o.id
    JOIN public.member_roles mr ON mr.member_id = om.id
    JOIN public.roles r ON r.id = mr.role_id
    WHERE o.id = org
      AND o.status = 'active'
      AND om.user_id = auth.uid()
      AND om.active = true
      AND r.code IN ('organization_owner', 'organization_administrator')
  );
$$;

REVOKE ALL ON FUNCTION public.can_manage_organization(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.can_manage_organization(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.create_organization(org_name text)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_clean_name text;
  v_org_id uuid;
  v_member_id uuid;
  v_owner_role_id uuid;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'unauthenticated: sessão obrigatória.';
  END IF;

  v_clean_name := btrim(regexp_replace(COALESCE(org_name, ''), '[[:cntrl:]]', '', 'g'));
  IF char_length(v_clean_name) < 2 OR char_length(v_clean_name) > 120 THEN
    RAISE EXCEPTION 'invalid_organization_name: nome deve ter entre 2 e 120 caracteres.';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = v_uid) THEN
    RAISE EXCEPTION 'profile_missing: perfil do usuário não encontrado.';
  END IF;

  SELECT id INTO v_owner_role_id
  FROM public.roles
  WHERE code = 'organization_owner';

  IF v_owner_role_id IS NULL THEN
    RAISE EXCEPTION 'rbac_not_seeded: papel organization_owner ausente.';
  END IF;

  INSERT INTO public.organizations (name)
  VALUES (v_clean_name)
  RETURNING id INTO v_org_id;

  INSERT INTO public.organization_members (organization_id, user_id, active)
  VALUES (v_org_id, v_uid, true)
  RETURNING id INTO v_member_id;

  INSERT INTO public.member_roles (member_id, role_id)
  VALUES (v_member_id, v_owner_role_id);

  PERFORM public.sync_legacy_user_role(v_org_id, v_uid);

  INSERT INTO public.audit_logs (organization_id, actor_id, action, target_type, target_id, metadata)
  VALUES (
    v_org_id,
    v_uid,
    'organization.created',
    'organization',
    v_org_id::text,
    jsonb_build_object('name', v_clean_name, 'role', 'organization_owner')
  );

  RETURN v_org_id;
END;
$$;

REVOKE ALL ON FUNCTION public.create_organization(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_organization(text) TO authenticated;
```

## 5. Grants e Revokes
- `authenticated`: `SELECT` em `roles`, `permissions`, `role_permissions`, `member_roles`; `EXECUTE` em `can_manage_organization(uuid)` e `create_organization(text)`.
- `PUBLIC` e `anon`: zero privilégios.

## 6. RLS
- Catálogo (`roles`, `permissions`, `role_permissions`): leitura para `authenticated`.
- `member_roles_read_same_org`: leitura apenas de membros da mesma organização ativa usando `IN (SELECT public.current_organization_ids())` (P1).

## 7. Funções
- `validate_member_role_scope()`, `sync_legacy_user_role(uuid, uuid)`, `can_manage_organization(uuid)`, `create_organization(text)`.

## 8. Triggers
- `trg_validate_member_role_scope` (`BEFORE INSERT OR UPDATE ON public.member_roles`).

## 9. Índices
- `member_roles_member_idx`, `member_roles_role_idx`.

## 10. Seeds
- 19 papéis (6 `platform`, 13 organizacionais/evento/self) e 52 permissões + matriz `role_permissions` idempotentes.

## 11. Validações
- Trigger de escopo bloqueia papéis `platform` e `self` em `member_roles`.
- `can_manage_organization` exige `organizations.status = 'active'`.

## 12. Testes
1. Inserir papel `platform_super_admin` em `member_roles` -> falha (`invalid_role_scope`).
2. `create_organization` cria org + membro + `organization_owner` + `user_roles` + `audit_logs` atomicamente.

## 13. Critérios de Sucesso
- 19 papéis e 52 permissões semeados; zero divergência entre `member_roles` e `user_roles`.

## 14. Riscos
- Enquanto `listOrganizations` em `src/lib/organizations.functions.ts` ler `user_roles`, alterações manuais diretas no banco fora das RPCs causariam dessincronização (mitigado por `REVOKE ALL ... FROM authenticated` em `user_roles`).

## 15. Rollback
- Reexecutável via `IF NOT EXISTS` e `ON CONFLICT DO UPDATE/NOTHING`. Rollback exige remoção de C/D/E primeiro e restauração de `can_manage_organization`/`create_organization`.

## 16. Pós-condições
- Fonte única de verdade RBAC pronta para Master Admin (Migration C) e Convites (Migration D).
