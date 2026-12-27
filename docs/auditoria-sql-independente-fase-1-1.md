# Auditoria SQL Independente — Fase 1.1

Data: 27/12/2026  
Projeto alvo: **Homologação (`tjzdryjssynpxtxnsdcw`)** — PostgreSQL 17.2  
Commit base auditado: `48fbb97`

---

## 1. Achados Identificados e Corrigidos

| ID | Gravidade | Arquivo / Seção | Causa e Consequência | Correção Aplicada | Comprovação |
|---|---|---|---|---|---|
| **F11-01** | **ALTO** | `migration-00-fundacao.md` (§3.2) | `organization_members.user_id` usava `ON DELETE CASCADE`, podendo apagar `member_roles` e deixar organizações sem proprietário. | Alterado para `ON DELETE RESTRICT`; exclusão de conta exige rotina controlada. | Inspeção SQL + `sql-audit.test.ts` |
| **F11-02** | **ALTO** | `migration-A-estrutura.md`, `migration-B-rbac.md`, `migration-C-master-admin.md`, `migration-D-convites.md` | `organizations.status` (`suspended` / `archived`) não era verificado em `can_manage_organization`, `rename_organization`, `has_org_permission` e `accept_invitation`. | Adicionada exigência `o.status = 'active'` em todas as funções de permissão, renomeação e aceite de convite. | Inspeção SQL + revisão de dependências |
| **F11-03** | **ALTO** | `migration-D-convites.md` (§3.2, §3.5) | `create_invitation` e `set_member_role` não validavam hierarquia de delegação (ex.: papel de escopo `event` com permissão de convite poderia delegar `organization_administrator`). | Adicionada verificação explícita de hierarquia (`organization_owner` para papéis `organization`, exceto `organization_owner`). | Inspeção SQL + `rbac.test.ts` |
| **F11-04** | **ALTO** | `migration-D-convites.md` (§3.4) | `accept_invitation` não exigia `email_confirmed_at IS NOT NULL` em `auth.users`. | Adicionada validação explícita de e-mail confirmado em `auth.users`. | Inspeção SQL |
| **F11-05** | **MÉDIO** | `migration-D-convites.md` (§3.5) | `revoke_member_role` adquiria locks em `organization_members` em ordem não serializada ao remover múltiplos owners concorrentemente (risco de deadlock). | Adicionado `pg_advisory_xact_lock(hashtext('evora_org_roles_' || org_id))` antes dos locks de linha. | Análise de concorrência PostgreSQL 17 |
| **F11-06** | **MÉDIO** | `migration-00-fundacao.md` (§3.5) & `migration-C` (§3.4) | Verificação de `request.jwt.claim.role` não cobria o formato JSON `request.jwt.claims` do PostgREST mais recente. | Atualizado para `COALESCE(request.jwt.claim.role, request.jwt.claims::jsonb ->> 'role', ...)`. | Inspeção SQL |
| **F11-07** | **MÉDIO** | `migration-E-crm-lgpd.md` (§3.3) | `privacy_requests` dependia apenas de `GRANT` por coluna + `WITH CHECK` sem trigger de imutabilidade de campos originais nem auditoria automática. | Adicionado trigger `trg_guard_privacy_request_fields` que força estado inicial, preenche `resolved_by`/`resolved_at` e grava `audit_logs`. | Inspeção SQL + `security-phase1.test.ts` |
| **F11-08** | **MÉDIO** | `migration-E-crm-lgpd.md` (§3.2) | `submit_crm_lead` possui deduplicação apenas por e-mail (10 min), sem proteção contra IPs distintos. | Documentado explicitamente que `/contato` permanece bloqueado até rate limiting por IP/CAPTCHA na Server Function/Edge. | Documentação e Riscos §14 |
| **F11-09** | **BAIXO** | `migration-B-rbac.md` (§1) | Texto citava "49 permissões" no Objetivo e "52 permissões" nos Critérios (SQL real tem 52). | Padronizado para **52 permissões** e todas as 16 seções obrigatórias incluídas nos 6 arquivos. | `sql-audit.test.ts` |

---

## 2. Verificação do Backup Registrado (Seção 19)

- Documentação registra referência ao bucket privado `database_export_26_12_26`, arquivo `f71c4f38-…_261226.backup` (`422.002` bytes).
- **Status:** Não acessado, não baixado e não excluído nesta fase. Permanece pendente a verificação de origem, integridade e teste de restauração em ambiente isolado antes de qualquer piloto com dados reais.
