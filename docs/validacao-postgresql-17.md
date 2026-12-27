# Validação PostgreSQL 17.12 — Fase 1.2.1

Data: 27/12/2026  
Alvo: PostgreSQL 17.12 (`tjzdryjssynpxtxnsdcw`)

---

## 1. Escopo e Limitação Declarada

- **PostgreSQL local:** Não disponível neste workspace (`psql` e `pg_ctl` ausentes).
- **Banco remoto:** Não utilizado como laboratório (proibido executar DDL/DML remoto nesta fase).
- **Validação realizada:**
  1. **Sintática e Estrutural (PostgreSQL 17.12):** Revisão linha a linha (`gen_random_uuid()`, `timestamptz`, `jsonb`, `ON CONFLICT`, `FOR UPDATE`, `pg_advisory_xact_lock`, `SET search_path = public`, `SECURITY INVOKER` no trigger de auditoria).
  2. **Dependências:** Ordem verificada: `Migration 0` -> `Migration A` -> `Migration B` -> `Migration C` -> `Migration D` -> `Migration E`.
  3. **Testes Estáticos Automatizados:** Executados via `src/test/sql-audit.test.ts` (16 seções, `SET search_path = public`, `ENABLE ROW LEVEL SECURITY`, ausência de P1/P8, trigger de auditoria sem bypass `SECURITY DEFINER`, e paridade 100% com TypeScript).
  4. **Validação em PostgreSQL 17.12 Real:** **PENDENTE** — será executada exclusivamente após aplicação controlada via fluxo autorizado do Lovable no projeto de homologação (`tjzdryjssynpxtxnsdcw`).
