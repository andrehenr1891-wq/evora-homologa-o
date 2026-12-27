# Relatório da Migration 0 — Fundação e Segurança (Fase 1.2)

Data: 27/12/2026  
Arquivo SQL revisado: [migration-00-fundacao.md](sql-proposto/migration-00-fundacao.md)  
Projeto destino: **Homologação (`tjzdryjssynpxtxnsdcw`)**

---

## 1. Status de Execução

- **Migration 0 aplicada no banco remoto?** **NÃO.**
- **Motivo:** Este workspace não possui acesso operacional direto ao banco gerenciado pelo Lovable Cloud (`tjzdryjssynpxtxnsdcw`) nem autorização explícita prévia do usuário para execução remota.

## 2. Resultado da Revisão Técnica (Fase 3)

- **Classificação:** **APROVADA** (para execução controlada no Lovable Cloud de homologação após preflight remoto).
- **Integridade referencial:** `organization_members_user_id_fkey` com `ON DELETE RESTRICT` protege histórico e owners.
- **Trigger de perfil:** `on_auth_user_created` (`AFTER INSERT ON auth.users`) chama `create_signup_profile()` (`SECURITY DEFINER`, `SET search_path = public`), sanitiza `display_name`, usa `ON CONFLICT (id) DO NOTHING`.
- **Privilégios:** `REVOKE ALL` de `PUBLIC`/`anon`/`authenticated` + grants mínimos + `ALTER DEFAULT PRIVILEGES FOR ROLE postgres`.
- **Auditoria:** `trg_audit_logs_immutable` usa `SECURITY INVOKER` + validação dupla de `current_user` e `request.jwt.claim.role`/`request.jwt.claims` (Fase 1.2.1).
- **Transação:** Todos os comandos são compatíveis com execução transacional única (sem `CONCURRENTLY`).

## 3. Instrução para Execução Controlada (Após Autorização)

1. Confirmar no painel Lovable Cloud que o projeto ativo é `tjzdryjssynpxtxnsdcw` (nunca `wcmedqcbcijaasuuiysd`).
2. Executar as queries de preflight de [relatorio-fase-1-2-preflight.md](relatorio-fase-1-2-preflight.md).
3. Aplicar **exclusivamente** o bloco SQL de `docs/sql-proposto/migration-00-fundacao.md` via mecanismo de migration autorizado do Lovable.
4. Registrar horário, resultado e executar as consultas de [validacao-pos-migration-00.md](validacao-pos-migration-00.md).
