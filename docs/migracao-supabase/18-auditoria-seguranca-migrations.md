# Auditoria de Segurança em PostgreSQL 17.12 Local — Fase 2B

Data (UTC): `2026-12-27T02:38:00Z`

---

## Cenários Executados no PostgreSQL 17.12 Real (Instância 1)

| Teste | Resultado Real Observado |
|---|---|
| `on_auth_user_created` (`auth.users -> profiles`) | **Aprovado** (`2` usuários criados -> `2` perfis gerados automaticamente) |
| Isolamento multi-tenant (`Org A` vs `Org B`) | **Aprovado** (`User A` vê `0` linhas de `Org B`; `rename_organization(Org B)` falha) |
| `prevent_audit_log_mutation()` + GUC forjado | **Aprovado** (`authenticated` com `request.jwt.claim.role = 'service_role'` bloqueado ao tentar `DELETE`) |
| `bootstrap_first_platform_admin()` | **Aprovado** (`authenticated` bloqueado; `service_role` executa 1x e 2ª tentativa falha) |
| Convites, replay e último `organization_owner` | **Aprovado** (`create_invitation` -> `accept_invitation` OK; replay falha; `revoke_member_role` no único owner falha) |
| CRM (`submit_crm_lead`) & LGPD (`privacy_requests`) | **Aprovado** (`anon` envia 1x e 2ª chamada em <10min falha; titular insere `privacy_requests` com auditoria) |

- **Limitação documentada:** Os testes locais utilizaram stubs para `auth.users`, `auth.uid()` e `auth.jwt()` via `SET LOCAL`; a validação com JWTs reais do Supabase Auth ocorrerá após a execução remota autorizada em `nphsdnpskxagiycbhuep`.
