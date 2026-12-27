# Matriz de Requisitos da Fase 1

Data: 27/12/2026

---

| Requisito | Classificação Oficial | Evidência / Motivo |
|---|---|---|
| Isolamento de repositório para homologação (`tjzdryjssynpxtxnsdcw`) | **CONCLUÍDO E COMPROVADO** | `supabase/config.toml`, `.env` e `git remote -v` |
| Especificação SQL completa das Migrations 0 e A–E | **CONCLUÍDO E COMPROVADO** | `docs/sql-proposto/migration-*.md` + `sql-audit.test.ts` |
| Contrato RBAC TypeScript (6 globais, 13 org, 52 permissões) | **CONCLUÍDO E COMPROVADO** | `src/modules/identity/rbac.ts` + `rbac.test.ts` + `sql-audit.test.ts` |
| Lint, TypeScript, testes unitários e Build (Client/SSR/Nitro) | **CONCLUÍDO E COMPROVADO** | `bun run lint`, `tsc --noEmit`, `bun test` (21/21), `bun run build` |
| Rotas públicas, `/auth`, `/reset-password` e `/organizacoes` (UI/RPC) | **IMPLEMENTADO, NÃO VALIDADO** | Código implementado; persistência real aguarda validação pós-migrations |
| Aplicação da Migration 0 no banco `tjzdryjssynpxtxnsdcw` | **AGUARDANDO AUTORIZAÇÃO** | Pacote pronto (`SHA256: b7b163c9...`); aguarda aprovação e execução no Lovable Cloud |
| Aplicação das Migrations A–E no banco `tjzdryjssynpxtxnsdcw` | **BLOQUEADO** | Bloqueadas até aplicação e validação da Migration 0 |
| Regeneração de `src/integrations/supabase/types.ts` e migração de `listOrganizations` | **AGUARDANDO LOVABLE** | Depende da aplicação das migrations no banco remoto |
| Auditoria de backup e teste de restauração (`database_export_26_12_26`) | **AGUARDANDO LOVABLE** | Sem acesso ao Storage privado a partir deste workspace |
| Bootstrap do primeiro Master Admin | **AGUARDANDO AUTORIZAÇÃO** | Depende da Migration C e aprovação explícita via `service_role` |
| Testes RLS A/B e E2E com gravação em homologação | **BLOQUEADO** | Aguardam Migrations 0 e A–E + autorização explícita |
| Formulário público `/contato` (`crm_leads`) | **NÃO IMPLEMENTADO** | Página exibe aviso honesto; aguarda Migration E + rate limit IP/CAPTCHA |
