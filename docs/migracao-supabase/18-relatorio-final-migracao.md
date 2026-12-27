# Relatório Final da Migração — Lovable Cloud -> Supabase Próprio (`EVORA Homologação`)

Data (UTC): `2026-12-27T02:56:00Z`  
Projeto: **`EVORA Homologação` (`nphsdnpskxagiycbhuep`)** — Região `sa-east-1` — PostgreSQL `17.12.0.012`  
Produção (`wcmedqcbcijaasuuiysd`): **Intocada**  
Lovable Cloud antigo (`tjzdryjssynpxtxnsdcw`): **Preservado como referência**

---

## 1. Migrations Aplicadas e Registradas (`supabase db push --remote=nphsdnpskxagiycbhuep`)

| Ordem | Migration | Bytes | SHA-256 | Status |
|---|---|---:|---|---|
| 1 | `20261226235959_base_schema.sql` | 8216 | `cbc84940e8fd4607f12d32043457234d0fea782d67d74f17687c0b1a67a534da` | **CONCLUÍDO E VALIDADO** |
| 2 | `20261227000000_00_fundacao.sql` | 6634 | `b7b163c96dc6b4c07cbbd87ff6992d84b27e70a41608703fad5b590b4956c984` | **CONCLUÍDO E VALIDADO** |
| 3 | `20261227000001_A_estrutura.sql` | 5861 | `f1d1f02b549df556fdb4a650c9ea92231ba2fc4ec0118f8767716f485c631900` | **CONCLUÍDO E VALIDADO** |
| 4 | `20261227000002_B_rbac.sql` | 25106 | `6ce255b1297130776369b51d34b514dbedfa4cdbcde723d46d491be96bc223c8` | **CONCLUÍDO E VALIDADO** |
| 5 | `20261227000003_C_master_admin.sql` | 9148 | `555716c55d04b862ae80d510aaca2453727678e1ff6690fb8d30e8e12df46f73` | **CONCLUÍDO E VALIDADO** |
| 6 | `20261227000004_D_convites.sql` | 17615 | `f57d7744a9f6657d598dbcef7e720450496ff1edd5b590656c44222604a4a28f` | **CONCLUÍDO E VALIDADO** |
| 7 | `20261227000005_E_crm_lgpd.sql` | 9766 | `24d00b5a53471fd8d25eb697cd48361d82f907d5b820675a3c68832d645da8ca` | **CONCLUÍDO E VALIDADO** |

## 2. Integração e Testes Reais Executados em `nphsdnpskxagiycbhuep`

- `src/integrations/supabase/types.ts` regenerado oficialmente via `bunx supabase gen types typescript --project-id nphsdnpskxagiycbhuep --schema public`.
- `src/lib/organizations.functions.ts` migrado para `has_org_permission(org, 'organization.update')`.
- `src/routes/auth.tsx` migrado para `supabase.auth.signInWithOAuth({ provider: "google" })`.
- **11/11 testes reais de integração aprovados** com JWTs reais contra `https://nphsdnpskxagiycbhuep.supabase.co`: Auth login, trigger `on_auth_user_created`, criação de organizações A/B, isolamento multi-tenant RLS A/B, `has_org_permission`, bloqueio de `bootstrap_first_platform_admin` para `authenticated`, imutabilidade de `audit_logs`, convite + aceite + anti-replay, `submit_crm_lead` + privacidade de `crm_leads`, e isolamento de `privacy_requests` (com limpeza controlada ao final).

## 3. Pendências Remanescentes

- Configurar Google OAuth (Client ID/Secret) e Redirect URLs no Supabase Dashboard de `nphsdnpskxagiycbhuep` (quando ativar login Google em homologação).
- Bootstrap do primeiro Master Admin via `service_role` quando autorizado para conta real do proprietário.
- Rate limit por IP / CAPTCHA antes de abrir `/contato` ao público.
