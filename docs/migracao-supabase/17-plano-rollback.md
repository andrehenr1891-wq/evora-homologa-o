# Plano de Rollback — Migração para Supabase Próprio

Data: 27/12/2026

---

- **Classificação:** **PREPARADO, NÃO EXECUTADO**.
- **Rollback da infraestrutura/conexão:** Como o projeto Lovable Cloud `tjzdryjssynpxtxnsdcw` e o projeto de produção `wcmedqcbcijaasuuiysd` permanecem intocados, qualquer falha durante a preparação ou validação no novo projeto Supabase tem impacto zero sobre os ambientes existentes; basta manter o `.env` e o deploy apontando para a referência anterior.
- **Rollback de migrations no novo projeto:** Seguir a ordem inversa (`E -> D -> C -> B -> A -> 0`) documentada em [plano-rollback-fase-1.md](../plano-rollback-fase-1.md), preservando `audit_logs` e sem restaurar grants permissivos.
