# Plano Revisável de Migração SQL — Fase 1 (NÃO Aplicado)

> **Importante:** Este documento consolida a ordem de execução, dependências e correções dos achados **S1–S9** e **P1–P11**. O SQL completo e revisável de cada etapa está separado nos 6 documentos em [docs/sql-proposto/](sql-proposto/migration-00-fundacao.md). **Nenhuma migration foi executada** e nenhuma alteração deve ser feita manualmente em `supabase/migrations/` ou `drizzle/` (regra `AGENTS.md`).

---

## 1. Identificação do Ambiente Alvo

- **Homologação (alvo exclusivo):** `tjzdryjssynpxtxnsdcw` (PostgreSQL 17.2, US East — Northern Virginia).
- **Produção (proibido acessar/alterar neste ciclo):** `wcmedqcbcijaasuuiysd`.

---

## 2. Sequência Obrigatória de Migrations (Via Fluxo Autorizado Lovable)

| Ordem | Documento SQL Completo | Escopo Principal | Achados Resolvidos |
|---|---|---|---|
| **0** | [migration-00-fundacao.md](sql-proposto/migration-00-fundacao.md) | Trigger `auth.users -> create_signup_profile()`, revogação de grants excessivos, `ALTER DEFAULT PRIVILEGES`, FK `organization_members.user_id -> auth.users.id`, proteção de imutabilidade de `audit_logs`. | S1, S2, S3, S4, S5, P3, P6 |
| **A** | [migration-A-estrutura.md](sql-proposto/migration-A-estrutura.md) | Evolução aditiva de `profiles` (`phone`, `updated_at`), `organizations` (`slug`, `status`), `audit_logs` (`organization_id` nullable, `target_type`, `target_id`, `metadata`), índice `actor_id + occurred_at DESC`, reutilização de `audit_org_time_idx`, políticas de leitura globais/org sem vazamento. | P8, P10 |
| **B** | [migration-B-rbac.md](sql-proposto/migration-B-rbac.md) | Catálogo RBAC (`roles`, `permissions`, `role_permissions`, `member_roles`), seeds idempotentes (6 papéis globais + 13 organizacionais + 49 permissões), correção `IN (SELECT current_organization_ids())`, ponte `user_roles <-> member_roles`, validação de escopo, atualização transacional de `create_organization()`. | S6, P1, P2, P4, P5, P6, P7, P11 |
| **C** | [migration-C-master-admin.md](sql-proposto/migration-C-master-admin.md) | Tabela `platform_admins`, funções `is_platform_admin()`, `has_platform_permission()`, `has_org_permission()`, políticas RLS sem recursão, `bootstrap_first_platform_admin()` restrito a `service_role` com lock e auditoria. | P4, P6, P10 |
| **D** | [migration-D-convites.md](sql-proposto/migration-D-convites.md) | Tabelas `invitations` e `invitation_roles`, RPCs transacionais (`create_invitation`, `revoke_invitation`, `accept_invitation`, `set_member_role`, `revoke_member_role`), política `members_read` para gestores, bloqueio de remoção do último `organization_owner`, locks contra concorrência. | S9, P4, P6, P7 |
| **E** | [migration-E-crm-lgpd.md](sql-proposto/migration-E-crm-lgpd.md) | Tabelas `crm_leads` e `privacy_requests`, política `INSERT` restrita para titular LGPD, RPC `submit_crm_lead()` server-side com validação e anti-spam/duplicidade. | P4, P6, P9 |

---

## 3. Resumo das Correções P1–P11

- **P1:** Substituído `om.organization_id = any(public.current_organization_ids())` por `om.organization_id IN (SELECT public.current_organization_ids())`.
- **P2:** Especificada ponte de compatibilidade `user_roles <-> member_roles` via sincronização em `create_organization()`, `accept_invitation()`, `set_member_role()` e `revoke_member_role()`, mais backfill idempotente.
- **P3:** Trigger `on_auth_user_created` em `auth.users` criado na **Migration 0** antes de qualquer dependência de `profiles`.
- **P4:** SQL completo e revisável fornecido para todas as funções críticas nos arquivos `docs/sql-proposto/migration-*.md`.
- **P5:** `public.has_org_permission()` e `public.is_platform_admin()` / `public.has_platform_permission()` definidos como única fonte de verdade de autorização; `can_manage_organization()` alinhada para consultar `member_roles` (com fallback seguro durante transição).
- **P6:** Todas as tabelas e funções aplicam `REVOKE ALL ... FROM PUBLIC, anon, authenticated` seguido apenas dos `GRANT` mínimos necessários.
- **P7:** Triggers/constraints e RPCs validam `roles.scope` antes de inserir em `member_roles`, `invitation_roles` ou `platform_admins`.
- **P8:** Reutilizado o índice `audit_org_time_idx` já existente no banco; removido `audit_logs_org_occurred_idx` duplicado.
- **P9:** Política `INSERT` e estrutura de `privacy_requests` impedem que o titular informe `status != 'open'`, `resolved_at`, `resolved_by` ou `internal_notes`.
- **P10:** Políticas em `profiles` consolidadas sem redundância permissiva.
- **P11:** Documentação e SQL alinhados à estrutura real de `organization_members` (`active boolean not null default true`).

---

## 4. Plano de Descontinuação de `user_roles`

1. **Fase 1 (Atual):** `user_roles` permanece funcional em sincronia unidirecional controlada pelas RPCs (`member_roles` é a fonte primária; `user_roles` é espelhada para `owner | administrator | collaborator` para manter `listOrganizations` compatível).
2. **Pós-Migration B–D e regeneração de `types.ts`:** Atualizar `src/lib/organizations.functions.ts` para consultar `has_org_permission` / `member_roles`.
3. **Fase 2 (Limpeza controlada):** Após validar que nenhuma query ou RPC lê `user_roles`, remover a sincronização e arquivar/dropar `user_roles` em migration dedicada.
