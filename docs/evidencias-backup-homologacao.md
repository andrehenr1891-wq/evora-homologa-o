# Evidências de Auditoria do Backup — Homologação

Data: 27/12/2026  
Referência: Bucket privado `database_export_26_12_26`, arquivo `f71c4f38-d765-44f0-92ee-0d9d4cec5a2f_261226.backup` (inspecionado a partir do arquivo `bucket-database_export_26_12_26-files.zip` enviado pelo proprietário).

---

## 1. Situação da Verificação

| Critério | Situação | Evidência Observada |
|---|---|---|
| Existência e nome do objeto | **COMPROVADO** | `f71c4f38-d765-44f0-92ee-0d9d4cec5a2f_261226.backup` |
| Tamanho | **COMPROVADO** | `422002` bytes (exatamente 422.002 bytes) |
| Checksum SHA-256 | **COMPROVADO** | `61D9778609AFDCCE2A360564F6D4CDB17D8F36EC1F8E0203DFCF7284110B0884` |
| Formato PostgreSQL válido | **COMPROVADO** | Cabeçalho binário `50 47 44 4D 50 01 10 00` (`PGDMP` — `pg_dump -Fc` formato custom v1.16) |
| Privacidade do bucket & PITR Lovable Cloud | **PENDENTE** | Requer conferência direta no painel do Lovable Cloud (`tjzdryjssynpxtxnsdcw`) |
| Restauração prática (`pg_restore`) | **PENDENTE / BLOQUEIO PARA PILOTO** | `pg_restore`/PostgreSQL local ausente neste workspace; executar teste em instância isolada antes de dados reais |

## 2. Avaliação de Risco para Migration 0

- O arquivo de backup é um `PGDMP` legítimo e íntegro em tamanho/checksum local, e as tabelas de negócio em `tjzdryjssynpxtxnsdcw` estão vazias segundo o preflight anterior.
- O arquivo local extraído permaneceu exclusivamente na área temporária `scratch/` (fora do repositório Git).
