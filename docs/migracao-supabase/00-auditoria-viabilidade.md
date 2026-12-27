# Fase 0 — Auditoria de Viabilidade e Inventário (Lovable Cloud -> Supabase Próprio)

Data: 27/12/2026  
Ambiente de referência atual: Lovable Cloud (`tjzdryjssynpxtxnsdcw`, PostgreSQL `17.12`)  
Projeto pessoal existente (não utilizado automaticamente): `qiggkqtoejfzsdywfkyv`  
Produção (bloqueio absoluto): `wcmedqcbcijaasuuiysd`

---

## 1. Inventário do Repositório (Seção 3.1)

- **Branch:** `main`
- **HEAD atual:** `0190345` (`docs(evora): registrar checksum SHA-256 e formato PGDMP do backup`)
- **Commits locais não enviados para `origin/main` (`[ahead 2]`):** `dff1574` e `0190345`.
- **Alteração local preexistente preservada:** `M src/routeTree.gen.ts`.
- **Arquivos protegidos (`AGENTS.md`):** `supabase/migrations/` (inexistente), `drizzle/` (intacto), `src/integrations/supabase/types.ts` (intacto), `AGENTS.md` (intacto).
- **Stack e versões:** Node `v24.16.0`, Bun `1.5.0`, Supabase CLI `3.8.0`, TanStack Start `1.168.61`, React `19.2.0`, `@supabase/supabase-js` `^2`, `@lovable.dev/cloud-auth-js` `^1.3.0`.
- **Chamadas RPC existentes:** `create_organization` e `rename_organization` em `src/lib/organizations.functions.ts`.
- **Edge Functions (`supabase/functions/`):** Nenhuma implementada.
- **Storage no código (`src/`):** Nenhuma chamada `.storage.` implementada.
- **Variáveis de ambiente atuais (nomes apenas):** `SUPABASE_PROJECT_ID`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_URL`, `VITE_SUPABASE_PROJECT_ID`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_SUPABASE_URL` (ausentes no `.env` local: `SUPABASE_SERVICE_ROLE_KEY`, `DATABASE_URL`).

---

## 2. Inventário do Backend Atual (`tjzdryjssynpxtxnsdcw`, Seção 3.2)

- **Configuração conhecida (evidência de auditoria anterior):** PostgreSQL `17.12`; 5 tabelas públicas (`organizations`, `organization_members`, `profiles`, `user_roles`, `audit_logs`); 22 colunas; 15 constraints; 11 índices; 5 funções `SECURITY DEFINER`; 6 políticas RLS; 1 enum (`organization_role`); `drizzle.__drizzle_migrations` vazia; 0 registros nas tabelas de negócio/identidade; bucket privado `database_export_26_12_26` (`f71c4f38-d765-44f0-92ee-0d9d4cec5a2f_261226.backup`, `422002` bytes, `PGDMP`, SHA-256 `61D9778609AFDCCE2A360564F6D4CDB17D8F36EC1F8E0203DFCF7284110B0884`).
- **Configuração pendente / depende de acesso ao painel Lovable:** Políticas exatas de Auth (e-mail, templates, TTL), configurações Google OAuth gerenciadas, secrets de servidor e disponibilidade de PITR.

---

## 3. Inventário das Migrations Propostas (Seção 3.3)

| Migration | Arquivo (`docs/sql-proposto/`) | SHA-256 (Bloco SQL) | Bytes | Situação |
|---|---|---|---:|---|
| 0 | `migration-00-fundacao.md` | `b7b163c96dc6b4c07cbbd87ff6992d84b27e70a41608703fad5b590b4956c984` | 6634 | Não aplicada |
| A | `migration-A-estrutura.md` | `f1d1f02b549df556fdb4a650c9ea92231ba2fc4ec0118f8767716f485c631900` | 5861 | Não aplicada |
| B | `migration-B-rbac.md` | `6ce255b1297130776369b51d34b514dbedfa4cdbcde723d46d491be96bc223c8` | 25106 | Não aplicada |
| C | `migration-C-master-admin.md` | `555716c55d04b862ae80d510aaca2453727678e1ff6690fb8d30e8e12df46f73` | 9148 | Não aplicada |
| D | `migration-D-convites.md` | `f57d7744a9f6657d598dbcef7e720450496ff1edd5b590656c44222604a4a28f` | 17615 | Não aplicada |
| E | `migration-E-crm-lgpd.md` | `24d00b5a53471fd8d25eb697cd48361d82f907d5b820675a3c68832d645da8ca` | 9766 | Não aplicada |

---

## 4. Respostas de Viabilidade (Seção 3.4)

1. **O código atual é compatível com Supabase próprio?**  
   **Sim.** `src/integrations/supabase/client.ts`, `client.server.ts` e `auth-middleware.ts` utilizam `@supabase/supabase-js` padrão e aceitam tanto chaves `sb_publishable_*`/`sb_secret_*` quanto JWTs legados.
2. **Quais integrações dependem exclusivamente do Lovable Cloud?**  
   Apenas o wrapper de OAuth `src/integrations/lovable/index.ts` (`@lovable.dev/cloud-auth-js`) e o provisionamento automático de secrets/banco pelo painel do Lovable Cloud.
3. **Quais chamadas utilizam `@lovable.dev/cloud-auth-js`?**  
   Exclusivamente `lovable.auth.signInWithOAuth("google", ...)` em `src/routes/auth.tsx` (via `src/integrations/lovable/index.ts`).
4. **Quais chamadas precisam ser substituídas?**  
   Na Fase 4 (após criação e validação do novo Supabase), substituir `lovable.auth.signInWithOAuth` em `src/routes/auth.tsx` por `supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo: `${window.location.origin}/auth` } })`.
5. **Quais variáveis de ambiente precisam existir?**  
   Frontend: `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_SUPABASE_PROJECT_ID`. Servidor/CLI: `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_PROJECT_ID`.
6. **Quais funções dependem de recursos específicos do Lovable?**  
   Nenhuma RPC SQL depende do Lovable. No build/app, `@lovable.dev/vite-tanstack-config` compila para Nitro (`cloudflare-module`), funcionando de forma independente em Cloudflare Workers ou Node/Vite.
7. **O Lovable permite conectar esse projeto existente a um Supabase externo?**  
   Projetos já provisionados no Lovable Cloud gerenciam o backend internamente e normalmente não permitem trocar o banco embutido por um Supabase externo sem criar um novo projeto Lovable conectado ao Supabase ou publicar fora do Lovable Cloud. Isso deve ser conferido pelo proprietário no painel do Lovable antes da Fase 8.
8. **Se não permitir, qual será o fluxo alternativo de publicação?**  
   **Alternativa A:** Criar um novo projeto Lovable conectado ao Supabase próprio via integração oficial. **Alternativa B:** Manter o repositório no GitHub (`evora-homologa-o`) e publicar o build Nitro (`cloudflare-module`) diretamente no Cloudflare Workers/Pages ou Vercel com as variáveis de ambiente do novo Supabase.
9. **Quais funcionalidades precisam de adaptação?**  
   Configuração manual de Site URL, Redirect URLs e Google OAuth no Supabase Dashboard; substituição do botão Google OAuth em `src/routes/auth.tsx`; e liberação formal de `supabase/migrations/` em `AGENTS.md` (Gate 4).
10. **Quais riscos impedem a migração imediata?**  
    (a) Ausência de Project Ref do novo projeto Supabase dedicado de homologação (Gate 2); (b) necessidade de aprovação para editar `AGENTS.md` / `supabase/migrations/` (Gate 4); (c) necessidade de decisão do proprietário sobre o fluxo de publicação fora do Lovable Cloud (Gate 7).
