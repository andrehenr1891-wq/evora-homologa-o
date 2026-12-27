# Inventário de Funções SECURITY DEFINER — Fase 1.1

Data: 27/12/2026

| Função | Migration | Tipo | `search_path` | `PUBLIC` / `anon` | `authenticated` | `service_role` | Controle Principal |
|---|---|---|---|---|---|---|---|
| `create_signup_profile()` | 0 | `DEFINER` | `public` | Revogado | Revogado | `EXECUTE` (+ `supabase_auth_admin`, `postgres`) | Trigger `auth.users`, sanitiza nome |
| `prevent_audit_log_mutation()` | 0 | `DEFINER` | `public` | Revogado | Revogado | Trigger interno | Bloqueia `anon`/`authenticated` por JWT/role |
| `touch_updated_at()` | A | `INVOKER` | `public` | Revogado | Revogado | Trigger interno | Atualiza `updated_at := now()` |
| `rename_organization(uuid, text)` | A | `DEFINER` | `public` | Revogado | `EXECUTE` | Inherente | `can_manage_organization` + `status = 'active'` + audit |
| `validate_member_role_scope()` | B | `DEFINER` | `public` | Revogado | Revogado | Trigger interno | Exige `scope IN ('organization', 'event')` |
| `sync_legacy_user_role(uuid, uuid)` | B | `DEFINER` | `public` | Revogado | Revogado | Chamada interna | Ponte unidirecional `member_roles -> user_roles` |
| `can_manage_organization(uuid)` | B | `DEFINER` | `public` | Revogado | `EXECUTE` | Inherente | `status = 'active'` + `member_roles` |
| `create_organization(text)` | B | `DEFINER` | `public` | Revogado | `EXECUTE` | Inherente | Atômica: org + membro + owner + legado + audit |
| `validate_platform_admin_role_scope()` | C | `DEFINER` | `public` | Revogado | Revogado | Trigger interno | Exige `scope = 'platform'` |
| `is_platform_admin()` | C | `DEFINER` | `public` | Revogado | `EXECUTE` | Inherente | Consulta `platform_admins` sem recursão RLS |
| `has_platform_permission(text)` | C | `DEFINER` | `public` | Revogado | `EXECUTE` | Inherente | Verifica permissão `platform` ativa |
| `has_org_permission(uuid, text)` | C | `DEFINER` | `public` | Revogado | `EXECUTE` | Inherente | Verifica `o.status = 'active'` + permissão org |
| `bootstrap_first_platform_admin(uuid)` | C | `DEFINER` | `public` | Revogado | Revogado | `EXECUTE` | Lock exclusivo, e-mail confirmado, uso único |
| `create_invitation(...)` | D | `DEFINER` | `public` | Revogado | `EXECUTE` | Inherente | Valida permissão, hierarquia, hash SHA-256 |
| `revoke_invitation(uuid)` | D | `DEFINER` | `public` | Revogado | `EXECUTE` | Inherente | `FOR UPDATE`, apenas `pending`, audit |
| `accept_invitation(text)` | D | `DEFINER` | `public` | Revogado | `EXECUTE` | Inherente | `FOR UPDATE`, e-mail verificado, org ativa, uso único |
| `set_member_role(uuid, text)` | D | `DEFINER` | `public` | Revogado | `EXECUTE` | Inherente | Bloqueia autoelevação e hierarquia superior |
| `revoke_member_role(uuid, text)` | D | `DEFINER` | `public` | Revogado | `EXECUTE` | Inherente | `pg_advisory_xact_lock`, protege último owner |
| `submit_crm_lead(...)` | E | `DEFINER` | `public` | `PUBLIC` revogado; `anon` `EXECUTE` | `EXECUTE` | `EXECUTE` | Validação server-side + deduplicação 10 min |
| `guard_privacy_request_fields()` | E | `DEFINER` | `public` | Revogado | Revogado | Trigger interno | Protege campos internos LGPD + audit automático |
