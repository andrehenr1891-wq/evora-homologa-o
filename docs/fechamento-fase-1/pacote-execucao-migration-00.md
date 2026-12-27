# Pacote de Execução Controlada — Migration 0

Data: 27/12/2026  
Status: **AGUARDANDO AUTORIZAÇÃO E EXECUÇÃO VIA LOVABLE CLOUD**

---

1. **Projeto de destino:** `tjzdryjssynpxtxnsdcw` (**HOMOLOGAÇÃO** — PostgreSQL 17.12).
2. **Nome do arquivo SQL:** `docs/sql-proposto/migration-00-fundacao.md`
3. **SHA-256 do arquivo:** `DE1EDBA53410C19C2AB770C250E30B4A19432DEDF033E280AEEACC65784498DC`  
   **SHA-256 do bloco SQL (`6634` bytes):** `b7b163c96dc6b4c07cbbd87ff6992d84b27e70a41608703fad5b590b4956c984`
4. **Commit de origem:** `9d6169d`
5. **Pré-requisitos:** Confirmar `tjzdryjssynpxtxnsdcw`, zero órfãos em `organization_members.user_id`, backup preservado.
6. **Papel executor esperado:** `postgres` (via executor autorizado do Lovable Cloud).
7. **Verificação do ambiente (executar antes):**
   ```sql
   SELECT current_database(), current_user, session_user, version(), now();
   ```
8. **SQL integral a executar:** Bloco SQL completo de [migration-00-fundacao.md](../sql-proposto/migration-00-fundacao.md) (linhas 24–189; não reproduzido em duplicidade para manter o hash único como fonte de verdade).
9. **Procedimento transacional:** Executar em transação única (`BEGIN; ... COMMIT;`) no Lovable Cloud. Se o executor não suportar transação única para todos os comandos, interromper e validar bloco a bloco com diagnóstico prévio.
10. **Critérios de interrupção:** Qualquer divergência de Project ID, presença de dados inesperados, erro de sintaxe/permissão ou falha parcial interrompe imediatamente (não avançar para Migration A).
11. **Consultas de validação posterior:** Executar integralmente [validacao-pos-migration-00.md](../validacao-pos-migration-00.md).
12. **Plano de rollback:** Documentado em [plano-rollback-fase-1.md](../plano-rollback-fase-1.md) (remover triggers e FK se necessário; nunca restaurar grants amplos de `anon`/`PUBLIC`).
13. **Evidências que precisam ser salvas:** Output do preflight, log/horário UTC da execução, resultado das 4 consultas pós-execução e confirmação de `0` erros.
14. **Responsável pela aprovação:** Proprietário do projeto (André) + operador autorizado no Lovable Cloud.
15. **Declaração expressa:** **O projeto de produção (`wcmedqcbcijaasuuiysd`) NÃO será acessado, consultado ou alterado em nenhuma etapa deste pacote.**
