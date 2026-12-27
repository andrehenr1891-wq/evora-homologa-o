# Validação de Reprodutibilidade — Fase 2B

Data (UTC): `2026-12-27T02:38:00Z`

---

- **Instância 1 (`127.0.0.1:55432`, `evora_migration_test`):** 7 migrations aplicadas em transação única (`--single-transaction -v ON_ERROR_STOP=1`) -> `INSTANCE_1_ALL_7_MIGRATIONS_OK` + `ALL_PG17_SECURITY_TESTS_PASSED`.
- **Instância 2 (`127.0.0.1:55433`, `evora_migration_test`):** Banco recriado do zero a partir de instância vazia com as mesmas 7 migrations -> `INSTANCE_2_ALL_7_MIGRATIONS_OK`.
- **Conclusão:** Sequência 100% determinística, transacional e reprodutível em PostgreSQL `17.12`.
