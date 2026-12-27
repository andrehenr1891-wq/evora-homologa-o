# Auditoria Final de Segurança (DevSecOps) — Fase 1

Data: 27/12/2026

---

## 1. Controles Verificados no Código e SQL Proposto

- **RLS e Grants:** Todas as tabelas novas em `docs/sql-proposto/` habilitam RLS e aplicam `REVOKE ALL ... FROM PUBLIC, anon, authenticated`.
- **Funções `SECURITY DEFINER` e `INVOKER`:** Todas fixam `SET search_path = public` e qualificam objetos com `public.` / `auth.`. `prevent_audit_log_mutation()` usa `SECURITY INVOKER` com validação dupla de `current_user` e `request.jwt.*`.
- **Segredos e `.env`:** `.env` local contém apenas chaves públicas (`SUPABASE_PROJECT_ID`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_URL`, `VITE_*`); nenhum segredo privado versionado.
- **Autorização Server-Side e Zod:** `src/lib/organizations.functions.ts` usa `requireSupabaseAuth` + Zod; `src/modules/identity/rbac.ts` implementa 6 papéis globais, 13 organizacionais, 52 permissões e schemas estritos (`privacyRequestSchema.strict()`).

## 2. Riscos Residuais Abertos (Dependem de Banco / Infraestrutura)

1. **Banco remoto ainda no estado inicial:** Migrations 0 e A–E ainda não foram aplicadas em `tjzdryjssynpxtxnsdcw`.
2. **Rate limiting por IP / CAPTCHA:** `/contato` permanece sem formulário ativo até configuração de rate limit por IP/CAPTCHA antes da abertura pública.
3. **Imutabilidade de `audit_logs`:** `postgres`, `supabase_admin` e `service_role` mantêm acesso administrativo no mesmo banco.
