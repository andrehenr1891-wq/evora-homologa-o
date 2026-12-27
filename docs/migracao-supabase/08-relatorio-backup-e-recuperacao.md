# Relatório de Backup e Recuperação — Fase 1 (Provisionamento)

Data (UTC): `2026-12-27T02:17:00Z`

---

- **Arquivo local verificado:** `f71c4f38-d765-44f0-92ee-0d9d4cec5a2f_261226.backup` (`422002` bytes).
- **SHA-256:** `61D9778609AFDCCE2A360564F6D4CDB17D8F36EC1F8E0203DFCF7284110B0884`
- **Formato:** PostgreSQL custom archive `PGDMP` v1.16 (compatível com PostgreSQL 17).
- **Ferramentas locais (`pg_restore`, `psql`, `docker`):** Ausentes neste workspace; restauração isolada pendente em ambiente com PostgreSQL 17 local.
- **Decisão:** O backup **não** será restaurado automaticamente sobre `nphsdnpskxagiycbhuep`; o novo projeto será construído de forma limpa pelas 6 migrations revisadas (`0 -> A -> B -> C -> D -> E`).
