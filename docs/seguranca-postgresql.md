# Segurança PostgreSQL e Revisão de Achados — Fase 1

Data: 27/12/2026  
Ambiente alvo: **Homologação (`tjzdryjssynpxtxnsdcw`)** — PostgreSQL 17.2.

---

## 1. Tratamento dos Achados da Auditoria de Banco (S1–S9)

| Código | Achado na Auditoria | Correção Especificada | Status Atual |
|---|---|---|---|
| **S1** | `create_signup_profile()` sem trigger em `auth.users` | Trigger `on_auth_user_created` (`AFTER INSERT ON auth.users`) + sanitização de `raw_user_meta_data` + backfill idempotente | SQL especificado em [migration-00-fundacao.md](sql-proposto/migration-00-fundacao.md); aguarda aplicação |
| **S2** | Grants excessivos nas 5 tabelas existentes | `REVOKE ALL ... FROM PUBLIC, anon, authenticated` + `GRANT` mínimo por operação | SQL especificado em `migration-00-fundacao.md`; aguarda aplicação |
| **S3** | Privilégios padrão permissivos no schema `public` | `REVOKE CREATE ON SCHEMA public FROM PUBLIC` + `ALTER DEFAULT PRIVILEGES FOR ROLE postgres` | SQL especificado em `migration-00-fundacao.md`; aguarda aplicação |
| **S4** | `audit_logs` dependia só da ausência de política para impedir escrita | `REVOKE INSERT, UPDATE, DELETE` de `anon`/`authenticated` + trigger `trg_audit_logs_immutable` | SQL especificado em `migration-00-fundacao.md`; aguarda aplicação |
| **S5** | `organization_members.user_id` sem FK para `auth.users` | FK `organization_members_user_id_fkey` (`ON DELETE CASCADE`) | SQL especificado em `migration-00-fundacao.md`; aguarda aplicação |
| **S6** | `user_roles` sem vínculo estrutural com `organization_members` | Nova `member_roles` com FK para `organization_members` + ponte `sync_legacy_user_role()` | SQL especificado em [migration-B-rbac.md](sql-proposto/migration-B-rbac.md); aguarda aplicação |
| **S7** | Histórico de migrations ausente no repositório | Documentação versionada em `docs/sql-proposto/` respeitando bloqueio `AGENTS.md` em `supabase/migrations/` | Documentado; execução via Lovable |
| **S9** | Gestores não conseguem listar membros da organização | Política `members_read` usando `has_org_permission(organization_id, 'organization.members.view')` | SQL especificado em [migration-D-convites.md](sql-proposto/migration-D-convites.md); aguarda aplicação |

*(Nota: Não houve achados S8 ou S10–S16 no relatório oficial de auditoria fornecido para esta fase.)*

---

## 2. Tratamento dos Defeitos do Plano Anterior (P1–P11)

- **P1:** Substituído `= any(public.current_organization_ids())` por `IN (SELECT public.current_organization_ids())` em `member_roles_read_same_org`.
- **P2:** Ponte `sync_legacy_user_role()` e backfill idempotente entre `member_roles` e `user_roles`.
- **P3:** Trigger `on_auth_user_created` garantido na Migration 0 antes de qualquer FK para `profiles`.
- **P4:** SQL completo escrito para todas as funções críticas (zero pseudocódigo).
- **P5:** `has_org_permission()` e `is_platform_admin()` / `has_platform_permission()` como fonte única de verdade.
- **P6:** Revogações completas (`REVOKE ALL ... FROM PUBLIC, anon, authenticated`) em todas as tabelas e funções.
- **P7:** Triggers `validate_member_role_scope()` e `validate_platform_admin_role_scope()` impedem papéis incompatíveis com o escopo.
- **P8:** Índice `audit_org_time_idx` reutilizado sem duplicação em `audit_logs`.
- **P9:** `privacy_requests` restringe `GRANT INSERT (user_id, request_type, notes)` e `WITH CHECK` impedindo injeção de `status`, `internal_notes`, `resolved_by` e `resolved_at`.
- **P10:** Políticas redundantes em `profiles` consolidadas em `profiles_read_self_or_platform`.
- **P11:** Modelo de `organization_members` alinhado à coluna real `active boolean`.

---

## 3. Revisão Individual das Funções `SECURITY DEFINER` e Concorrência

Todas as funções `SECURITY DEFINER` nos arquivos `docs/sql-proposto/` atendem aos seguintes controles:
1. `SET search_path = public` explícito e referências qualificadas (`public.*`, `auth.*`).
2. `REVOKE ALL ON FUNCTION ... FROM PUBLIC, anon` (e `authenticated` quando exclusiva de `service_role` ou trigger).
3. Identidade extraída exclusivamente de `auth.uid()` (nunca de parâmetro enviado pelo cliente).
4. **Controle de concorrência:**
   - `bootstrap_first_platform_admin`: `LOCK TABLE public.platform_admins IN SHARE ROW EXCLUSIVE MODE` impede dois bootstraps simultâneos.
   - `accept_invitation` e `revoke_invitation`: `SELECT ... FOR UPDATE` na linha do convite impede aceite duplicado ou revogação concorrente.
   - `revoke_member_role`: `SELECT ... FOR UPDATE` nos owners ativos impede remoção simultânea do último `organization_owner`.
5. **Limitação de auditoria no mesmo banco:** `trg_audit_logs_immutable` bloqueia clientes PostgREST (`anon`/`authenticated`), mas `service_role` e superusuários do banco mantêm acesso administrativo para retenção legal/LGPD.
