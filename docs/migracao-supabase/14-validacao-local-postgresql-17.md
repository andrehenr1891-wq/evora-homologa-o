# Validação Local PostgreSQL 17 — Fase 2A

Data (UTC): `2026-12-27T02:27:00Z`

---

## 1. Ferramentas Disponíveis
- **Client tools instalados:** `pg_restore (PostgreSQL) 17.12` (`C:\Program Files\PostgreSQL\17\bin\pg_restore.exe`).
- **Servidor PostgreSQL 17 local / Docker:** **Ausentes** (instalado apenas `commandlinetools` do PG 17.12 conforme regra de não instalar servidor completo; serviço local existente é PG 16).

## 2. Limitação Declarada
- A extração real do DDL via `pg_restore 17.12` foi executada com sucesso (`0` erros).
- O teste prático de execução sequencial (`20261226235959_base_schema.sql` -> `20261227000000_00_fundacao.sql`) em um **servidor PostgreSQL 17.12 local descartável** permanece **PENDENTE** por ausência de instância PG 17 local/Docker.
- Nenhuma operação SQL foi executada contra `nphsdnpskxagiycbhuep`, `tjzdryjssynpxtxnsdcw` ou `wcmedqcbcijaasuuiysd`.
