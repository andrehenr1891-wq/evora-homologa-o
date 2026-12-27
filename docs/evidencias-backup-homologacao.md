# Evidências de Auditoria do Backup — Homologação

Data: 27/12/2026  
Referência histórica: Bucket privado `database_export_26_12_26`, arquivo `f71c4f38-…_261226.backup` (`422.002` bytes, `26/12/2026 23:55 UTC`).

---

## 1. Situação da Verificação

| Critério | Situação | Observação |
|---|---|---|
| Existência atual no Storage | **NÃO VERIFICADO** | Workspace não possui `SUPABASE_SERVICE_ROLE_KEY` nem acesso ao Storage privado de `tjzdryjssynpxtxnsdcw` |
| Privacidade do bucket | **NÃO VERIFICADO** | Registrado historicamente como privado; requer confirmação no painel Lovable Cloud |
| Tamanho e checksum | **NÃO VERIFICADO** | Sem acesso ao objeto remoto para validar hash SHA-256 ou formato `pg_dump` |
| Restaurabilidade | **PENDENTE / BLOQUEIO PARA PILOTO** | Não afirmar que é restaurável sem teste em instância isolada temporária |

## 2. Recomendações

1. **Não excluir, sobrescrever ou restaurar** sobre `tjzdryjssynpxtxnsdcw`.
2. Antes de qualquer piloto com dados reais, validar checksum, conteúdo e restauração em instância PostgreSQL 17 isolada.
