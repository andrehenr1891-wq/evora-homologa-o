# Inventário do Schema-Base Extraído — Fase 2A

Data (UTC): `2026-12-27T02:27:00Z`  
Ferramenta: `pg_restore (PostgreSQL) 17.12`  
Fonte: `f71c4f38-d765-44f0-92ee-0d9d4cec5a2f_261226.backup` (`422002` bytes, SHA-256 `61D9778609AFDCCE2A360564F6D4CDB17D8F36EC1F8E0203DFCF7284110B0884`)

---

## 1. Objetos Inventariados no Schema `public`

- **Tipo personalizado (1):** `public.organization_role` (`ENUM ('owner', 'administrator', 'collaborator')`).
- **Tabelas (5) e Colunas (22):**
  - `public.audit_logs` (5): `id`, `organization_id`, `actor_id`, `action`, `occurred_at`
  - `public.organization_members` (5): `id`, `organization_id`, `user_id`, `active`, `created_at`
  - `public.organizations` (4): `id`, `name`, `created_at`, `updated_at`
  - `public.profiles` (4): `id`, `display_name`, `preferences`, `created_at`
  - `public.user_roles` (4): `id`, `organization_id`, `user_id`, `role`
- **Funções (5 — todas `SECURITY DEFINER`, `SET search_path TO 'public'`):**
  - `can_manage_organization(uuid)`
  - `create_organization(text)`
  - `create_signup_profile()`
  - `current_organization_ids()`
  - `rename_organization(uuid, text)`
- **Constraints (15):** 5 PKs + 2 UNIQUE + 3 CHECK + 5 FKs (`audit_logs -> organizations`, `organization_members -> organizations`, `profiles -> auth.users`, `user_roles -> organizations`, `user_roles -> auth.users`).
- **Índices (11):** 7 implícitos de PK/UNIQUE + 4 explícitos (`audit_org_time_idx`, `members_user_org_idx`, `roles_org_idx`, `roles_user_org_idx`).
- **Políticas RLS (6, com RLS habilitado nas 5 tabelas):** `audit_read`, `members_read`, `organizations_read`, `profiles_read`, `profiles_update`, `roles_read`.
- **Triggers:** `0`.
- **Dados:** `0` linhas em todas as 5 tabelas (`COPY ... FROM stdin; \.`).
