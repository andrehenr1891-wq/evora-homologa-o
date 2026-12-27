# Relatório de Idempotência e Rollback das Migrations — Fase 1.1

Data: 27/12/2026

---

## 1. Classificação de Idempotência por Migration

| Migration | Classificação | Observações |
|---|---|---|
| **0 — Fundação** | Reexecutável com verificação prévia | `CREATE OR REPLACE`, `DROP TRIGGER IF EXISTS`, `DO $$ IF NOT EXISTS` para FK, `ON CONFLICT DO NOTHING` no backfill. |
| **A — Estrutura** | Reexecutável com verificação prévia | `ADD COLUMN IF NOT EXISTS`, `DO $$ IF NOT EXISTS` para constraints, `CREATE UNIQUE INDEX IF NOT EXISTS`, `DROP POLICY IF EXISTS`. |
| **B — RBAC** | Reexecutável com verificação prévia | `CREATE TABLE IF NOT EXISTS`, seeds com `ON CONFLICT DO UPDATE/NOTHING`. |
| **C — Master Admin** | Reexecutável sem alteração | `CREATE TABLE IF NOT EXISTS`, `CREATE OR REPLACE FUNCTION`, `DROP POLICY IF EXISTS`. |
| **D — Convites** | Reexecutável sem alteração | `CREATE TABLE IF NOT EXISTS`, `CREATE INDEX IF NOT EXISTS`, `CREATE OR REPLACE FUNCTION`. |
| **E — CRM e LGPD** | Reexecutável sem alteração | `CREATE TABLE IF NOT EXISTS`, `CREATE OR REPLACE FUNCTION`, `DROP POLICY IF EXISTS`. |

---

## 2. Regras de Rollback e Preservação de Histórico

- **Ordem obrigatória:** `E -> D -> C -> B -> A -> 0`.
- **Irreversível sem perda se houver dados:** dropar tabelas novas (`crm_leads`, `privacy_requests`, `invitations`, `member_roles`) após entrada em uso operacional descartaria esses registros — dependente de backup prévio antes de rollback em ambiente com dados.
- **Nunca apagar `audit_logs`** durante rollback.
- **Nunca restaurar grants permissivos** para `anon` ou `PUBLIC` nas 5 tabelas base.
