# Plano de Rollback — Fase 1 (Homologação)

Data: 27/12/2026  
Ambiente alvo: **Homologação (`tjzdryjssynpxtxnsdcw`)**.

---

## 1. Princípios de Reversão

1. Nenhuma migration destrutiva existe nesta fase; todas as evoluções são aditivas.
2. **Nunca** apagar `public.audit_logs` ou histórico financeiro/LGPD existente.
3. Reverter na ordem inversa da aplicação (**E -> D -> C -> B -> A -> 0**) via fluxo autorizado do Lovable.

---

## 2. Procedimento de Rollback por Migration

- **Rollback Migration E:** `DROP FUNCTION IF EXISTS public.submit_crm_lead(...); DROP TABLE IF EXISTS public.privacy_requests, public.crm_leads;`
- **Rollback Migration D:** `DROP FUNCTION IF EXISTS public.revoke_member_role, public.set_member_role, public.accept_invitation, public.revoke_invitation, public.create_invitation; DROP TABLE IF EXISTS public.invitation_roles, public.invitations;` e restaurar política anterior de `organization_members`.
- **Rollback Migration C:** `DROP FUNCTION IF EXISTS public.bootstrap_first_platform_admin, public.has_org_permission, public.has_platform_permission, public.is_platform_admin; DROP TABLE IF EXISTS public.platform_admins;` e restaurar `profiles_read_self`.
- **Rollback Migration B:** Restaurar `create_organization()` e `can_manage_organization()` anteriores; `DROP FUNCTION IF EXISTS public.sync_legacy_user_role, public.validate_member_role_scope; DROP TABLE IF EXISTS public.member_roles, public.role_permissions, public.permissions, public.roles;`
- **Rollback Migration A:** `DROP INDEX IF EXISTS public.organizations_slug_unique_idx, public.audit_logs_actor_occurred_idx;` e remover colunas adicionadas apenas se não houver dados dependentes.
- **Rollback Migration 0:** `DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users; DROP TRIGGER IF EXISTS trg_audit_logs_immutable ON public.audit_logs;` (manter `REVOKE` de `anon`/`PUBLIC` ativo).
