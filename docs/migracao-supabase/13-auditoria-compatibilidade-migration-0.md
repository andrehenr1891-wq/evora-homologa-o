# Auditoria de Compatibilidade: Migration Base vs Migration 0

Data (UTC): `2026-12-27T02:27:00Z`

---

| Objeto | Criado pela Base (`20261226235959_base_schema.sql`) | Utilizado pela Migration 0 (`20261227000000_00_fundacao.sql`) | Compatível |
|---|---|---|---|
| `public.profiles` | `CREATE TABLE public.profiles` | `INSERT` backfill + `REVOKE/GRANT` | **Sim** |
| `public.organizations` | `CREATE TABLE public.organizations` | `REVOKE/GRANT` | **Sim** |
| `public.organization_members` | `CREATE TABLE public.organization_members` (sem FK para `auth.users`) | `ADD CONSTRAINT organization_members_user_id_fkey` + `REVOKE/GRANT` | **Sim** |
| `public.user_roles` | `CREATE TABLE public.user_roles` | `REVOKE/GRANT` | **Sim** |
| `public.audit_logs` | `CREATE TABLE public.audit_logs` | `REVOKE/GRANT` + `CREATE TRIGGER trg_audit_logs_immutable` | **Sim** |
| `public.create_signup_profile()` | `CREATE FUNCTION` (sem trigger) | `CREATE OR REPLACE FUNCTION` + `CREATE TRIGGER on_auth_user_created` | **Sim** |
| `public.organization_role` | `CREATE TYPE public.organization_role` | Preservado para compatibilidade (`Migration B`) | **Sim** |
| `auth.users` | Schema gerenciado pelo Supabase | Referenciado por FKs e trigger `on_auth_user_created` | **Sim** |

- **Observação de segurança:** A Migration Base reproduz fielmente o estado inicial, que ainda possui grants padrão do Supabase/Lovable; imediatamente na sequência, a **Migration 0** aplica os `REVOKE ALL`, `GRANT` mínimos, FK `ON DELETE RESTRICT`, trigger de `profiles` e trigger `prevent_audit_log_mutation()`.
