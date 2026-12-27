# Auditoria Final da Migration 0 — PostgreSQL 17.12 (Fase 1.2.1)

Data: 27/12/2026  
Projeto alvo: **Homologação (`tjzdryjssynpxtxnsdcw`)** — PostgreSQL **17.12**  
Arquivo auditado: [migration-00-fundacao.md](sql-proposto/migration-00-fundacao.md)

---

## 1. Consolidação dos Achados Críticos (A–E)

| Achado | Tema | Diagnóstico | Resolução / Decisão |
|---|---|---|---|
| **A** | Trigger de auditoria (`prevent_audit_log_mutation`) | A versão anterior usava `SECURITY DEFINER` com fallback para `current_user`. Em `SECURITY DEFINER`, `current_user` é o proprietário (`postgres`), permitindo bypass silencioso quando sem JWT ou via `SET ROLE`. | Convertido para `SECURITY INVOKER` + validação dupla: exige `current_user IN ('postgres', 'supabase_admin', 'service_role')` **E** (quando houver JWT) `v_jwt_role = 'service_role'`. Ver [matriz-seguranca-trigger-auditoria.md](matriz-seguranca-trigger-auditoria.md). |
| **B** | Default privileges (`postgres` vs `supabase_admin`) | Tabelas atuais pertencem a `postgres`; `supabase_admin` é papel interno gerenciado pelo Supabase/Lovable. Alterar `supabase_admin` indiscriminadamente pode quebrar extensões/serviços internos. | Mantido `ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public` com menor escopo + `REVOKE ALL` explícito em cada tabela/função nas Migrations A–E. |
| **C** | Histórico de migrations | `drizzle.__drizzle_migrations` vazia (0 registros) e `supabase_migrations` ausente. `AGENTS.md` proíbe editar `supabase/migrations/` ou `drizzle/`. | Não criar tabela paralela; usar fluxo controlado do Lovable Cloud + scripts idempotentes + diagnóstico prévio em caso de falha. Ver [estrategia-historico-migrations-lovable.md](estrategia-historico-migrations-lovable.md). |
| **D** | Compatibilidade PostgreSQL 17.12 | Documentação anterior citava `17.2`. Sintaxe revisada para PostgreSQL `17.12` (`gen_random_uuid()`, `ON DELETE RESTRICT`, `SET search_path = public`, `SECURITY INVOKER`). | Documentação atualizada para `17.12`; execução real no PostgreSQL 17.12 permanece pendente da aplicação controlada no Lovable Cloud. |
| **E** | Backup e recuperação | Bucket `database_export_26_12_26` (`422.002` bytes) ainda sem checksum/restauração comprovada; porém tabelas de negócio em `tjzdryjssynpxtxnsdcw` estão vazias. | Risco baixo para Migration 0 (aditiva, sem perda de dados); conferência de backup gerenciado/PITR e restauração em instância isolada obrigatórias antes de piloto com dados reais. |

---

## 2. Parecer Técnico da Migration 0

**C. APROVADA PARA SOLICITAR AUTORIZAÇÃO DE APLICAÇÃO** — revisão técnica concluída no SQL para PostgreSQL 17.12, achado crítico do trigger corrigido, riscos e condições de execução documentados. **A Migration 0 ainda não foi executada.**
