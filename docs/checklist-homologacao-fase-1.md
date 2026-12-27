# Checklist de Homologação — Fase 1

Data: 27/12/2026  
Projeto alvo: **Homologação (`tjzdryjssynpxtxnsdcw`)**

---

## 1. Pré-requisitos de Governança e Ambiente

- [x] Repositório `evora-homologa-o` na branch `main` apontando exclusivamente para `tjzdryjssynpxtxnsdcw`.
- [x] Nenhuma credencial ou referência operacional para produção (`wcmedqcbcijaasuuiysd`).
- [x] Pastas protegidas (`supabase/migrations/`, `drizzle/`) intactas conforme `AGENTS.md`.
- [ ] Proposta de atualização de `AGENTS.md` aprovada pelo proprietário do projeto.

## 2. Aplicação das Migrations via Lovable (Em Ordem)

- [ ] Revisar e aplicar **Migration 0** (`docs/sql-proposto/migration-00-fundacao.md`).
- [ ] Revisar e aplicar **Migration A** (`docs/sql-proposto/migration-A-estrutura.md`).
- [ ] Revisar e aplicar **Migration B** (`docs/sql-proposto/migration-B-rbac.md`).
- [ ] Revisar e aplicar **Migration C** (`docs/sql-proposto/migration-C-master-admin.md`).
- [ ] Revisar e aplicar **Migration D** (`docs/sql-proposto/migration-D-convites.md`).
- [ ] Revisar e aplicar **Migration E** (`docs/sql-proposto/migration-E-crm-lgpd.md`).
- [ ] Regenerar `src/integrations/supabase/types.ts` via fluxo oficial do Lovable.

## 3. Validação Pós-Aplicação em Homologação

- [ ] Executar bateria de testes RLS A/B e segurança descrita em [testes-seguranca-fase-1.md](testes-seguranca-fase-1.md).
- [ ] Executar `bootstrap_first_platform_admin` via `service_role` para conta real verificada.
- [ ] Atualizar `src/lib/organizations.functions.ts` para consumir `has_org_permission` / `member_roles` após regeneração de `types.ts`.
- [ ] Executar suíte E2E Playwright completa com gravação autorizada em homologação.
