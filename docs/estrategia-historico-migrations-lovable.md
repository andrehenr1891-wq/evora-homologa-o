# Estratégia de Histórico de Migrations — Lovable Cloud

Data: 27/12/2026  
Projeto alvo: **Homologação (`tjzdryjssynpxtxnsdcw`)**

---

## 1. Diagnóstico do Preflight (Achado Crítico C)

- `drizzle.__drizzle_migrations`: `0` registros.
- `supabase_migrations`: schema inexistente.
- `AGENTS.md`: proíbe edição manual de `supabase/migrations/` e `drizzle/`.

---

## 2. Regras de Governança e Rastreabilidade

1. **Sem sistema paralelo:** Não criar tabelas improvisadas de controle de migrations no schema `public`. O controle de schema é gerenciado pelo fluxo oficial do **Lovable Cloud** (e suas futuras evoluções de `types.ts`).
2. **Idempotência controlada:** A Migration 0 utiliza `CREATE OR REPLACE`, `DROP TRIGGER IF EXISTS`, `IF NOT EXISTS` para FK e `ON CONFLICT DO NOTHING` no backfill, evitando falhas por reexecução controlada se necessário.
3. **Prevenção de aplicação duplicada e falhas parciais:**
   - Executar a Migration 0 em **uma única transação** (`BEGIN; ... COMMIT;`) no executor do Lovable Cloud; qualquer erro faz rollback automático de toda a Migration 0.
   - Antes de aplicar, registrar o commit Git (`HEAD`) e executar as consultas de preflight de [relatorio-fase-1-2-preflight.md](relatorio-fase-1-2-preflight.md).
   - Após aplicar, executar imediatamente [validacao-pos-migration-00.md](validacao-pos-migration-00.md) e registrar horário, resultado e hash do commit em [relatorio-migration-00.md](relatorio-migration-00.md).
   - Se houver falha parcial em execução não transacional, **não reaplicar às cegas**: diagnosticar o catálogo real (`pg_trigger`, `pg_constraint`, `role_table_grants`) primeiro.
