# Matriz de Compatibilidade RBAC (SQL vs TypeScript) — Fase 1.1

Data: 27/12/2026

---

## 1. Paridade Verificada

Confronto direto entre [migration-B-rbac.md](sql-proposto/migration-B-rbac.md) e [rbac.ts](../src/modules/identity/rbac.ts) (verificado automaticamente por [sql-audit.test.ts](../src/test/sql-audit.test.ts)):

| Dimensão | SQL (`Migration B`) | TypeScript (`rbac.ts`) | Divergências |
|---|---|---|---|
| Papéis globais (`scope = 'platform'`) | 6 papéis | 6 (`PLATFORM_ROLE_CODES`) | 0 |
| Papéis organizacionais/evento/self | 13 papéis | 13 (`ORG_ROLE_CODES`) | 0 |
| Permissões estáveis | 52 permissões | 52 (`PERMISSIONS`) | 0 |
| Regras de delegação | `create_invitation` / `set_member_role` | `canDelegateRole` / `delegableRoleSchema` | 0 |
| Campos LGPD (`privacy_requests`) | `GRANT` + `WITH CHECK` + trigger | `privacyRequestSchema.strict()` | 0 |

---

## 2. Compatibilidade com `user_roles` e Código Atual

- `src/integrations/supabase/types.ts`: **não modificado** (aguarda regeneração oficial após aplicação das migrations).
- `src/lib/organizations.functions.ts`: continua funcionando com `create_organization`, `rename_organization` e `user_roles` graças à ponte unidirecional `sync_legacy_user_role()` mantida na Migration B.
- **Tarefa futura (pós-migrations e regeneração de `types.ts`):** atualizar `listOrganizations` em `src/lib/organizations.functions.ts` para consultar `has_org_permission` / `member_roles` antes da descontinuação definitiva de `user_roles`.
