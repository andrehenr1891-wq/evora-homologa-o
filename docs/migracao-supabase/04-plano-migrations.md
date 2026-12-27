# Plano de Migrations Versionadas (`supabase/migrations/`)

Data: 27/12/2026  
Governança aprovada em `AGENTS.md`: liberação controlada de `supabase/migrations/` e regeneração oficial de `src/integrations/supabase/types.ts` via Supabase CLI.

---

| Ordem | Arquivo em `supabase/migrations/` | Origem (`docs/sql-proposto/`) | Bytes | SHA-256 | Situação |
|---|---|---|---:|---|---|
| 0 | `20261227000000_00_fundacao.sql` | `migration-00-fundacao.md` | 6634 | `b7b163c96dc6b4c07cbbd87ff6992d84b27e70a41608703fad5b590b4956c984` | **PREPARADO, NÃO EXECUTADO** |
| A | `20261227000001_A_estrutura.sql` | `migration-A-estrutura.md` | 5861 | `f1d1f02b549df556fdb4a650c9ea92231ba2fc4ec0118f8767716f485c631900` | **PREPARADO, NÃO EXECUTADO** |
| B | `20261227000002_B_rbac.sql` | `migration-B-rbac.md` | 25106 | `6ce255b1297130776369b51d34b514dbedfa4cdbcde723d46d491be96bc223c8` | **PREPARADO, NÃO EXECUTADO** |
| C | `20261227000003_C_master_admin.sql` | `migration-C-master-admin.md` | 9148 | `555716c55d04b862ae80d510aaca2453727678e1ff6690fb8d30e8e12df46f73` | **PREPARADO, NÃO EXECUTADO** |
| D | `20261227000004_D_convites.sql` | `migration-D-convites.md` | 17615 | `f57d7744a9f6657d598dbcef7e720450496ff1edd5b590656c44222604a4a28f` | **PREPARADO, NÃO EXECUTADO** |
| E | `20261227000005_E_crm_lgpd.sql` | `migration-E-crm-lgpd.md` | 9766 | `24d00b5a53471fd8d25eb697cd48361d82f907d5b820675a3c68832d645da8ca` | **PREPARADO, NÃO EXECUTADO** |

> **Regra de execução:** Aplicação individual e sequencial (`0 -> A -> B -> C -> D -> E`), exclusivamente após criação do novo projeto Supabase (`EVORA Homologação`), auditoria read-only e autorização explícita por migration.
