# Dry-Run Integral das 7 Migrations — PostgreSQL 17.12

Data (UTC): `2026-12-27T02:38:00Z`

---

| Ordem | Arquivo | Bytes | SHA-256 | Resultado (`--single-transaction`) |
|---|---|---:|---|---|
| 1 | `20261226235959_base_schema.sql` | 8216 | `cbc84940e8fd4607f12d32043457234d0fea782d67d74f17687c0b1a67a534da` | **Aprovado (0 erros)** |
| 2 | `20261227000000_00_fundacao.sql` | 6634 | `b7b163c96dc6b4c07cbbd87ff6992d84b27e70a41608703fad5b590b4956c984` | **Aprovado (0 erros)** |
| 3 | `20261227000001_A_estrutura.sql` | 5861 | `f1d1f02b549df556fdb4a650c9ea92231ba2fc4ec0118f8767716f485c631900` | **Aprovado (0 erros)** |
| 4 | `20261227000002_B_rbac.sql` | 25106 | `6ce255b1297130776369b51d34b514dbedfa4cdbcde723d46d491be96bc223c8` | **Aprovado (19 papéis, 52 permissões)** |
| 5 | `20261227000003_C_master_admin.sql` | 9148 | `555716c55d04b862ae80d510aaca2453727678e1ff6690fb8d30e8e12df46f73` | **Aprovado (0 erros)** |
| 6 | `20261227000004_D_convites.sql` | 17615 | `f57d7744a9f6657d598dbcef7e720450496ff1edd5b590656c44222604a4a28f` | **Aprovado (0 erros)** |
| 7 | `20261227000005_E_crm_lgpd.sql` | 9766 | `24d00b5a53471fd8d25eb697cd48361d82f907d5b820675a3c68832d645da8ca` | **Aprovado (0 erros)** |

## Achados Corrigidos Durante o Dry-Run Real
1. Em `20261226235959_base_schema.sql`, `CREATE TABLE` foi movido para antes de `CREATE FUNCTION` para compatibilidade com `check_function_bodies = on`.
2. Em `20261226235959_base_schema.sql`, adicionados `REVOKE ALL ... FROM PUBLIC, anon` + `GRANT EXECUTE ... TO authenticated` em `current_organization_ids()`, `can_manage_organization()`, `create_organization()` e `rename_organization()` — evitando que o `REVOKE ALL ON ALL FUNCTIONS` da Migration 0 bloqueasse `authenticated` em `current_organization_ids()`. Os 6 hashes originais (`00`–`E`) foram 100% preservados.
