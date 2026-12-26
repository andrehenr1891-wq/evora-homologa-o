# Plano revisável de migração SQL — Fase 1 (NÃO aplicado)

> **Importante:** Este documento é apenas o plano SQL revisável para aprovação e execução **via Lovable**, respeitando `AGENTS.md` (não editar `supabase/migrations/` nem `drizzle/` manualmente). **Nenhuma operação destrutiva é prevista.** Execute primeiro no projeto independente de **homologação** (estratégia P03).

## 1. Resumo das dependências e impacto

| Tabela / Objeto | Estado real atual | Impacto nos registros existentes | Operação destrutiva? |
|---|---|---|---|
| `profiles` | Existe (`id`, `display_name`, `preferences`, `created_at`) | Apenas adiciona `phone` (nullable) e `updated_at` (default `now()`) | Não |
| `organizations` | Existe (`id`, `name`, `created_at`, `updated_at`) | Apenas adiciona `slug` (nullable, único quando não nulo) e `status` (default `'active'`) | Não |
| `audit_logs` | Existe (`id`, `organization_id`, `actor_id`, `action`, `occurred_at`) | Torna `organization_id` nullable (auditoria global) e adiciona `target_type`, `target_id`, `metadata` (default `{}`) | Não |
| `organization_members` | Existe (`id`, `organization_id`, `user_id`, `active`, `created_at`) | Sem alteração destrutiva; referenciada por `member_roles` | Não |
| `user_roles` | Existe (`id`, `organization_id`, `user_id`, `role` enum `owner\|administrator\|collaborator`) | Mantida para compatibilidade com `listOrganizations` até a migração do frontend para `member_roles` | Não |
| `roles`, `permissions`, `role_permissions`, `member_roles` | Ausentes | Novas tabelas + seed de catálogo fixo (11 papéis canônicos + permissões da Fase 1) | Não |
| `platform_admins` | Ausente | Nova tabela global EVORA, sem conta padrão nem senha fixa | Não |
| `invitations`, `invitation_roles` | Ausentes | Novas tabelas para convites seguros com `token_hash` único | Não |
| `crm_leads` | Ausente | Nova tabela global comercial EVORA (sem `organization_id`) | Não |
| `privacy_requests` | Ausente | Nova tabela LGPD para exportação/exclusão/correção pelo titular | Não |

## 2. Pré-requisitos e ordem de execução

1. Confirmar projeto independente de homologação no Lovable Cloud.
2. Aplicar **Migration A** (evolução aditiva de `profiles`, `organizations`, `audit_logs`).
3. Aplicar **Migration B** (catálogo RBAC `roles`, `permissions`, `role_permissions`, `member_roles` + seeds idempotentes `ON CONFLICT DO NOTHING`).
4. Aplicar **Migration C** (`platform_admins` + helper `is_platform_admin()` em `SECURITY DEFINER` com `search_path = public`).
5. Aplicar **Migration D** (`invitations`, `invitation_roles` + RPCs transacionais `create_invitation`, `revoke_invitation`, `accept_invitation`).
6. Aplicar **Migration E** (`crm_leads` + `privacy_requests` + RPCs seguras).
7. Regenerar `src/integrations/supabase/types.ts` pelo Lovable e executar bateria de testes RLS A/B em homologação.

## 3. SQL proposto para revisão

### Migration A — Evolução compatível das tabelas existentes

```sql
-- profiles: adicionar phone e updated_at
alter table public.profiles
  add column if not exists phone text,
  add column if not exists updated_at timestamptz not null default now();

-- organizations: adicionar slug e status
alter table public.organizations
  add column if not exists slug text,
  add column if not exists status text not null default 'active'
    check (status in ('active', 'suspended', 'archived'));

create unique index if not exists organizations_slug_unique_idx
  on public.organizations (lower(slug))
  where slug is not null;

-- audit_logs: permitir auditoria global e enriquecer metadados
alter table public.audit_logs
  alter column organization_id drop not null,
  add column if not exists target_type text,
  add column if not exists target_id text,
  add column if not exists metadata jsonb not null default '{}'::jsonb;

create index if not exists audit_logs_org_occurred_idx
  on public.audit_logs (organization_id, occurred_at desc);

create index if not exists audit_logs_actor_occurred_idx
  on public.audit_logs (actor_id, occurred_at desc);

-- Imutabilidade estrita de audit_logs (sem INSERT/UPDATE/DELETE direto do cliente)
revoke insert, update, delete on public.audit_logs from anon, authenticated;
drop policy if exists "audit_logs_no_update" on public.audit_logs;
create policy "audit_logs_no_update" on public.audit_logs
  for update to authenticated using (false);
drop policy if exists "audit_logs_no_delete" on public.audit_logs;
create policy "audit_logs_no_delete" on public.audit_logs
  for delete to authenticated using (false);
```

### Migration B — Catálogo RBAC extensível (11 perfis)

```sql
create table if not exists public.roles (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  scope text not null check (scope in ('platform', 'organization', 'event', 'self')),
  description text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.permissions (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  description text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.role_permissions (
  role_id uuid not null references public.roles(id) on delete cascade,
  permission_id uuid not null references public.permissions(id) on delete cascade,
  primary key (role_id, permission_id)
);

create table if not exists public.member_roles (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.organization_members(id) on delete cascade,
  role_id uuid not null references public.roles(id) on delete restrict,
  created_at timestamptz not null default now(),
  unique (member_id, role_id)
);

create index if not exists member_roles_member_idx on public.member_roles (member_id);
create index if not exists member_roles_role_idx on public.member_roles (role_id);

alter table public.roles enable row level security;
alter table public.permissions enable row level security;
alter table public.role_permissions enable row level security;
alter table public.member_roles enable row level security;

-- Catálogo: somente leitura para autenticados; sem escrita cliente
revoke insert, update, delete on public.roles, public.permissions, public.role_permissions, public.member_roles from anon, authenticated;
grant select on public.roles, public.permissions, public.role_permissions, public.member_roles to authenticated;

drop policy if exists "roles_read_authenticated" on public.roles;
create policy "roles_read_authenticated" on public.roles for select to authenticated using (true);

drop policy if exists "permissions_read_authenticated" on public.permissions;
create policy "permissions_read_authenticated" on public.permissions for select to authenticated using (true);

drop policy if exists "role_permissions_read_authenticated" on public.role_permissions;
create policy "role_permissions_read_authenticated" on public.role_permissions for select to authenticated using (true);

drop policy if exists "member_roles_read_same_org" on public.member_roles;
create policy "member_roles_read_same_org" on public.member_roles
  for select to authenticated
  using (
    exists (
      select 1
      from public.organization_members om
      where om.id = member_roles.member_id
        and om.organization_id = any(public.current_organization_ids())
    )
  );

-- Seed canônico dos 11 perfis (espelhado em src/modules/identity/rbac.ts)
insert into public.roles (code, scope, description) values
  ('master_administrator', 'platform', 'Administrador global da plataforma EVORA'),
  ('organization_owner', 'organization', 'Proprietário da organização'),
  ('organization_administrator', 'organization', 'Administrador da organização'),
  ('event_manager', 'event', 'Gestor de eventos atribuídos'),
  ('financial_operator', 'organization', 'Operador financeiro da organização'),
  ('collaborator', 'event', 'Colaborador com tarefas e check-in atribuídos'),
  ('supplier', 'event', 'Fornecedor com vínculo restrito'),
  ('service_provider', 'event', 'Prestador de serviços com vínculo restrito'),
  ('photographer', 'event', 'Fotógrafo com vínculo restrito'),
  ('sponsor', 'event', 'Patrocinador com acesso às próprias entregas'),
  ('participant', 'self', 'Participante com acesso aos próprios ingressos e dados')
on conflict (code) do nothing;

-- Seed das 14 permissões da Fase 1 (espelhado em src/modules/identity/rbac.ts)
insert into public.permissions (code, description) values
  ('organization.read', 'Consultar dados da organização ativa'),
  ('organization.update', 'Alterar dados cadastrais da organização'),
  ('member.read', 'Listar membros da organização'),
  ('member.invite', 'Emitir convites delegáveis para a organização'),
  ('member.revoke', 'Revogar convites ou acesso de membros'),
  ('audit.read.organization', 'Consultar auditoria da própria organização'),
  ('audit.read.platform', 'Consultar auditoria global da plataforma'),
  ('platform.admin.manage', 'Gerir administradores globais da plataforma'),
  ('platform.organizations.read', 'Listar metadados globais de organizações'),
  ('crm.leads.read', 'Consultar leads comerciais EVORA'),
  ('crm.leads.update', 'Atualizar status de leads comerciais EVORA'),
  ('privacy.request.create', 'Abrir solicitação LGPD do próprio titular'),
  ('privacy.request.read.own', 'Consultar próprias solicitações LGPD'),
  ('privacy.request.manage', 'Analisar e concluir solicitações LGPD')
on conflict (code) do nothing;

-- Mapeamento inicial mínimo (negar por padrão; papéis de org nunca escalam para plataforma)
insert into public.role_permissions (role_id, permission_id)
select r.id, p.id
from (values
  ('master_administrator', 'audit.read.platform'),
  ('master_administrator', 'platform.admin.manage'),
  ('master_administrator', 'platform.organizations.read'),
  ('master_administrator', 'crm.leads.read'),
  ('master_administrator', 'crm.leads.update'),
  ('master_administrator', 'privacy.request.manage'),
  ('organization_owner', 'organization.read'),
  ('organization_owner', 'organization.update'),
  ('organization_owner', 'member.read'),
  ('organization_owner', 'member.invite'),
  ('organization_owner', 'member.revoke'),
  ('organization_owner', 'audit.read.organization'),
  ('organization_owner', 'privacy.request.create'),
  ('organization_owner', 'privacy.request.read.own'),
  ('organization_administrator', 'organization.read'),
  ('organization_administrator', 'organization.update'),
  ('organization_administrator', 'member.read'),
  ('organization_administrator', 'member.invite'),
  ('organization_administrator', 'member.revoke'),
  ('organization_administrator', 'audit.read.organization'),
  ('organization_administrator', 'privacy.request.create'),
  ('organization_administrator', 'privacy.request.read.own'),
  ('event_manager', 'organization.read'),
  ('event_manager', 'member.read'),
  ('event_manager', 'privacy.request.create'),
  ('event_manager', 'privacy.request.read.own'),
  ('financial_operator', 'organization.read'),
  ('financial_operator', 'member.read'),
  ('financial_operator', 'privacy.request.create'),
  ('financial_operator', 'privacy.request.read.own'),
  ('collaborator', 'organization.read'),
  ('collaborator', 'privacy.request.create'),
  ('collaborator', 'privacy.request.read.own'),
  ('supplier', 'privacy.request.create'),
  ('supplier', 'privacy.request.read.own'),
  ('service_provider', 'privacy.request.create'),
  ('service_provider', 'privacy.request.read.own'),
  ('photographer', 'privacy.request.create'),
  ('photographer', 'privacy.request.read.own'),
  ('sponsor', 'privacy.request.create'),
  ('sponsor', 'privacy.request.read.own'),
  ('participant', 'privacy.request.create'),
  ('participant', 'privacy.request.read.own')
) as m(role_code, perm_code)
join public.roles r on r.code = m.role_code
join public.permissions p on p.code = m.perm_code
on conflict (role_id, permission_id) do nothing;
```

### Migration C — Administração global (`platform_admins`)

```sql
create table if not exists public.platform_admins (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  status text not null default 'active' check (status in ('active', 'revoked')),
  granted_by uuid references public.profiles(id),
  granted_at timestamptz not null default now(),
  revoked_at timestamptz
);

alter table public.platform_admins enable row level security;
revoke all on public.platform_admins from anon;
revoke insert, update, delete on public.platform_admins from authenticated;
grant select on public.platform_admins to authenticated;

create or replace function public.is_platform_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.platform_admins pa
    where pa.user_id = auth.uid()
      and pa.status = 'active'
  );
$$;

revoke all on function public.is_platform_admin() from public;
grant execute on function public.is_platform_admin() to authenticated;

drop policy if exists "platform_admins_read_self_or_admin" on public.platform_admins;
create policy "platform_admins_read_self_or_admin" on public.platform_admins
  for select to authenticated
  using (user_id = auth.uid() or public.is_platform_admin());
```

**Bootstrap seguro do primeiro Master Administrator:**
- Nenhuma senha fixa e nenhuma conta padrão.
- Executado uma única vez no servidor (SQL console administrativo / `service_role` auditado) para uma conta real já com e-mail verificado, gravando simultaneamente linha em `audit_logs` com `action = 'platform_admin.granted'` e `organization_id = null`.

### Migration D — Convites seguros (`invitations` e `invitation_roles`)

```sql
create table if not exists public.invitations (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  email text not null,
  token_hash text not null unique,
  invited_by uuid not null references public.profiles(id),
  status text not null default 'pending' check (status in ('pending', 'accepted', 'revoked', 'expired')),
  expires_at timestamptz not null,
  accepted_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists invitations_org_status_idx on public.invitations (organization_id, status);
create index if not exists invitations_email_idx on public.invitations (lower(email));

create table if not exists public.invitation_roles (
  invitation_id uuid not null references public.invitations(id) on delete cascade,
  role_id uuid not null references public.roles(id) on delete restrict,
  primary key (invitation_id, role_id)
);

alter table public.invitations enable row level security;
alter table public.invitation_roles enable row level security;
revoke insert, update, delete on public.invitations, public.invitation_roles from anon, authenticated;
grant select on public.invitations, public.invitation_roles to authenticated;

drop policy if exists "invitations_read_managers" on public.invitations;
create policy "invitations_read_managers" on public.invitations
  for select to authenticated
  using (public.can_manage_organization(organization_id));

drop policy if exists "invitation_roles_read_managers" on public.invitation_roles;
create policy "invitation_roles_read_managers" on public.invitation_roles
  for select to authenticated
  using (
    exists (
      select 1
      from public.invitations i
      where i.id = invitation_roles.invitation_id
        and public.can_manage_organization(i.organization_id)
    )
  );
```

**RPCs transacionais (todas `SECURITY DEFINER`, `set search_path = public`, `revoke all ... from public; grant execute ... to authenticated;`):**
- `create_invitation(org uuid, invite_email text, role_codes text[], token_hash text, expires_at timestamptz)`: exige `can_manage_organization(org)`, valida `token_hash` não vazio e `expires_at > now()`, proíbe `master_administrator`, `organization_owner` e `participant`, normaliza e-mail com `lower(trim(...))`, grava `invitations` + `invitation_roles` e registra `audit_logs` (`action = 'invitation.created'`, sem expor `token_hash`).
- `revoke_invitation(target_invitation_id uuid)`: exige `can_manage_organization(org)` da linha alvo, exige `status = 'pending'`, atualiza status para `'revoked'` e registra `audit_logs` (`action = 'invitation.revoked'`).
- `accept_invitation(raw_token_hash text)`: verifica `status = 'pending'`, `expires_at > now()`, correspondência exata com `lower(coalesce(auth.jwt() ->> 'email', ''))`, cria/reativa `organization_members`, copia `invitation_roles` → `member_roles` (`on conflict do nothing`), marca `status = 'accepted'` + `accepted_at = now()` e registra `audit_logs` (`action = 'invitation.accepted'`).

### Migration E — Leads comerciais e direitos LGPD

```sql
create table if not exists public.crm_leads (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  phone text,
  company text,
  event_type text,
  estimated_participants integer check (estimated_participants is null or estimated_participants > 0),
  need text not null,
  privacy_notice_version text not null,
  status text not null default 'new' check (status in ('new', 'qualified', 'meeting_scheduled', 'proposal_sent', 'negotiating', 'won', 'lost', 'completed')),
  submitted_at timestamptz not null default now()
);

create index if not exists crm_leads_status_submitted_idx on public.crm_leads (status, submitted_at desc);

alter table public.crm_leads enable row level security;
revoke all on public.crm_leads from anon;
revoke insert, delete on public.crm_leads from authenticated;
grant select, update on public.crm_leads to authenticated;

drop policy if exists "crm_leads_admin_read" on public.crm_leads;
create policy "crm_leads_admin_read" on public.crm_leads
  for select to authenticated using (public.is_platform_admin());

drop policy if exists "crm_leads_admin_update" on public.crm_leads;
create policy "crm_leads_admin_update" on public.crm_leads
  for update to authenticated using (public.is_platform_admin()) with check (public.is_platform_admin());

create table if not exists public.privacy_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  request_type text not null check (request_type in ('export', 'deletion', 'correction')),
  status text not null default 'open' check (status in ('open', 'in_review', 'completed', 'rejected')),
  notes text,
  requested_at timestamptz not null default now(),
  resolved_at timestamptz
);

create index if not exists privacy_requests_user_idx on public.privacy_requests (user_id, requested_at desc);

alter table public.privacy_requests enable row level security;
revoke all on public.privacy_requests from anon;
revoke delete on public.privacy_requests from authenticated;
grant select, insert, update on public.privacy_requests to authenticated;

drop policy if exists "privacy_requests_read_own_or_admin" on public.privacy_requests;
create policy "privacy_requests_read_own_or_admin" on public.privacy_requests
  for select to authenticated
  using (user_id = auth.uid() or public.is_platform_admin());

drop policy if exists "privacy_requests_insert_own" on public.privacy_requests;
create policy "privacy_requests_insert_own" on public.privacy_requests
  for insert to authenticated
  with check (user_id = auth.uid() and status = 'open');

drop policy if exists "privacy_requests_update_admin" on public.privacy_requests;
create policy "privacy_requests_update_admin" on public.privacy_requests
  for update to authenticated using (public.is_platform_admin()) with check (public.is_platform_admin());
```

## 4. Reversão e segurança

- Nenhuma tabela existente é removida ou sobrescrita.
- `audit_logs` permanece imutável (nunca reverter removendo histórico).
- Inserção pública em `crm_leads` deve ocorrer exclusivamente via server function/endpoint validado (com Zod e rate limiting antes da abertura pública).
- Antes de executar em produção: aprovar explicitamente após validar todos os testes positivos e negativos em homologação.
