# Estratégia de Migração do Banco — Lovable Cloud para Supabase Próprio

Data: 27/12/2026  
Origem (referência): Lovable Cloud `tjzdryjssynpxtxnsdcw` (PostgreSQL `17.12`)  
Destino: Novo projeto Supabase `EVORA Homologação` (`[AGUARDANDO PROJECT REF]`, `staging`, PostgreSQL `17`)

---

## 1. Classificação das Etapas

| Etapa | Status | Observação |
|---|---|---|
| Inventário de origem e hashes das Migrations 0 e A–E | **CONCLUÍDO E VALIDADO** | 6 arquivos SQL em `docs/sql-proposto/` com SHA-256 conferidos |
| Validação de integridade local do backup `.backup` | **CONCLUÍDO E VALIDADO** | `422002` bytes, `PGDMP` v1.16, SHA-256 `61D97786...` |
| Restauração isolada (`pg_restore`) | **BLOQUEADO** | `pg_restore`, `psql` e `docker` ausentes neste workspace |
| Criação e auditoria read-only do novo projeto Supabase | **BLOQUEADO** | Project Ref do novo projeto ainda não fornecido pelo proprietário |
| Aplicação sequencial das Migrations `0 -> A -> B -> C -> D -> E` | **PREPARADO, NÃO EXECUTADO** | Aguarda Project Ref + liberação de governança (`supabase/migrations/`) |

---

## 2. Estratégia Técnica (Esquema Limpo via Migrations)

1. **Não copiar schemas internos:** Não copiar `auth`, `storage`, `extensions`, `graphql` ou `pgbouncer` do projeto de referência nem restaurar dump completo sobre o novo projeto Supabase.
2. **Construção limpa:** Aplicar sequencialmente `Migration 0 -> A -> B -> C -> D -> E` sobre o novo projeto Supabase vazio, validando objetos, constraints, RLS e grants após cada etapa.
3. **Backup histórico (`bucket-database_export_26_12_26-files.zip`):**
   - Arquivo: `f71c4f38-d765-44f0-92ee-0d9d4cec5a2f_261226.backup` (`422002` bytes, `PGDMP`, SHA-256 `61D9778609AFDCCE2A360564F6D4CDB17D8F36EC1F8E0203DFCF7284110B0884`).
   - Comando para o proprietário validar em instância PostgreSQL 17 isolada (quando disponível):
     ```bash
     pg_restore --list f71c4f38-d765-44f0-92ee-0d9d4cec5a2f_261226.backup
     pg_restore --dbname="postgresql://postgres:<SENHA>@localhost:5432/evora_restore_test" --no-owner --no-privileges f71c4f38-d765-44f0-92ee-0d9d4cec5a2f_261226.backup
     ```
