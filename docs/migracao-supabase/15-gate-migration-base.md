# Gate da Migration Base — Fase 2A

Data (UTC): `2026-12-27T02:27:00Z`  
Arquivo: `supabase/migrations/20261226235959_base_schema.sql`  
Bytes: `7493`  
SHA-256: `08e84a701ee329bd5893bcff03219e7de59bb266b852d5b80009867d4ea2193a`

---

| Critério | Situação |
|---|---|
| Backup validado (`422002` bytes, SHA-256 `61D97786...`) | **Concluído** |
| DDL real extraído via `pg_restore 17.12` | **Concluído** |
| Comparação 100% com origem (`5` tabelas, `22` col, `15` constraints, `11` índices, `5` funções, `6` policies, `0` linhas) | **Concluído** |
| Compatibilidade estrutural com `Migration 0` | **Concluído** |
| Preservação dos 6 hashes (`0` e `A–E`) | **Concluído** |
| Teste prático em servidor PostgreSQL 17 local | **Pendente (sem servidor PG 17/Docker local)** |

## Parecer
**B — PARCIALMENTE APROVADA** *(extração real via `pg_restore 17.12`, comparação 100% idêntica com a origem, `20261226235959_base_schema.sql` revisada e 6 hashes originais preservados; única pendência é a ausência de servidor PostgreSQL 17/Docker local para dry-run em instância local antes da execução controlada no `nphsdnpskxagiycbhuep`).*
