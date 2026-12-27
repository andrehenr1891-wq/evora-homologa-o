# Relatório Final de Backup e Recuperação (Gate 2)

Data: 27/12/2026  
Projeto alvo: **Homologação (`tjzdryjssynpxtxnsdcw`)**

---

- **Backup inspecionado:** `f71c4f38-d765-44f0-92ee-0d9d4cec5a2f_261226.backup` (`422002` bytes).
- **SHA-256:** `61D9778609AFDCCE2A360564F6D4CDB17D8F36EC1F8E0203DFCF7284110B0884`
- **Formato:** `PGDMP` (`pg_dump` custom format v1.16, cabeçalho `50 47 44 4D 50 01 10 00` verificado).
- **Situação da recuperação:** **Parcialmente comprovada** (arquivo `PGDMP` válido e checksum calculado; restauração prática com `pg_restore` em instância PostgreSQL 17.12 isolada e verificação de privacidade/PITR no painel Lovable Cloud permanecem pendentes antes de piloto com dados reais).
