# Validação PostgreSQL 17 — Fase 1.1

Data: 27/12/2026  
Alvo: PostgreSQL 17.2 (`tjzdryjssynpxtxnsdcw`)

---

## 1. Escopo e Limitação Declarada

- **PostgreSQL local:** Não disponível neste workspace (`psql` e `pg_ctl` ausentes).
- **Banco remoto:** Não utilizado como laboratório (proibido executar DDL/DML remoto nesta fase).
- **Validação realizada:**
  1. **Sintática e Estrutural:** Revisão linha a linha para PostgreSQL 17 (`gen_random_uuid()`, `timestamptz`, `jsonb`, `ON CONFLICT`, `FOR UPDATE`, `pg_advisory_xact_lock`, `SET search_path = public`).
  2. **Dependências:** Ordem verificada: `Migration 0` (auth trigger + FK + grants + audit trigger) -> `Migration A` (colunas + rename_organization + audit_logs) -> `Migration B` (catálogo RBAC + seeds + ponte + create_organization) -> `Migration C` (platform_admins + has_org_permission + bootstrap) -> `Migration D` (invitations + member_roles RPCs) -> `Migration E` (crm_leads + privacy_requests).
  3. **Testes Estáticos Automatizados:** Executados via `src/test/sql-audit.test.ts` (verificação de 16 seções, `SET search_path = public`, `ENABLE ROW LEVEL SECURITY`, ausência de P1/P8 e paridade 100% com TypeScript).
  4. **Validação em PostgreSQL 17 Real:** **PENDENTE** — será executada exclusivamente após aplicação controlada via fluxo autorizado do Lovable no projeto de homologação (`tjzdryjssynpxtxnsdcw`).
