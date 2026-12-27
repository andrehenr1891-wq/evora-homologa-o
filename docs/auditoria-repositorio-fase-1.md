# Auditoria do Repositório — Fase 1 (Etapa Zero)

Data da auditoria: 27/12/2026  
Repositório: `https://github.com/andrehenr1891-wq/evora-homologa-o.git`  
Diretório: `C:\Users\Poliane Henrique\OneDrive\Documentos\Evora\evora-homologa-o`

---

## 1. Estado Git e Ferramentas

| Item | Evidência observada |
|---|---|
| Branch atual | `main` |
| Commit HEAD | `2852a81` (`chore(homolog): add supabase cli devDependency (3.8.0)`) |
| Commits recentes | `2852a81`, `764ba03`, `66cfd7b`, `a927f65`, `66fe362` |
| Remote `origin` | `https://github.com/andrehenr1891-wq/evora-homologa-o.git` (fetch e push) |
| Alterações preexistentes | `M src/routeTree.gen.ts` (aviso de quebra de linha LF/CRLF; preservado sem modificação destrutiva) |
| Node.js | `v24.16.0` |
| Bun | `1.5.0` |
| Supabase CLI (`bunx supabase`) | `3.8.0` |

---

## 2. Identificação de Ambiente e Isolamento

| Arquivo / Recurso | Valor observado | Classificação |
|---|---|---|
| `supabase/config.toml` | `project_id = "tjzdryjssynpxtxnsdcw"` | Homologação |
| `.env` (`SUPABASE_PROJECT_ID`, `VITE_SUPABASE_PROJECT_ID`) | `"tjzdryjssynpxtxnsdcw"` | Homologação |
| `.env` (`SUPABASE_URL`, `VITE_SUPABASE_URL`) | `https://c--cd8a779b-fe9f-463e-b981-b53f1341c5b6-prod.lovable.cloud` | Homologação (URL da instância Lovable Cloud vinculada ao projeto `tjzdryjssynpxtxnsdcw`) |
| Banco de Produção (referência) | `wcmedqcbcijaasuuiysd` | Não referenciado operacionalmente no repositório |

### Contradição Documentada em `AGENTS.md` (Sem Edição Direta)

O arquivo [AGENTS.md](../AGENTS.md) contém na seção `## Environment isolation`:

> *"Reserve this project for production and use an independent Lovable Cloud project for homologation; prove separation of data, accounts, storage and external services before explicitly authorized write tests, because preview and published code in one project share data."*

Esse texto foi herdado do projeto original (produção `wcmedqcbcijaasuuiysd`) antes do Remix para este repositório (`evora-homologa-o`), que já está configurado para o projeto de **homologação** (`tjzdryjssynpxtxnsdcw`).

**Proposta de correção para `AGENTS.md` (aguardando autorização humana para aplicar):**
Atualizar a seção `## Environment isolation` para explicitar que este repositório (`evora-homologa-o`, `tjzdryjssynpxtxnsdcw`) é o **ambiente exclusivo de homologação**, e que o projeto de produção (`wcmedqcbcijaasuuiysd`) não deve ser acessado ou alterado a partir deste workspace.

---

## 3. Inventário Técnico da Stack e Módulos

### Stack Principal (`package.json`, `tsconfig.json`, `vite.config.ts`)
- **Framework SSR/Router:** TanStack Start (`@tanstack/react-start` `1.168.61`) + TanStack Router (`1.170.42`) + Nitro (`3.0.260603-beta`), via `@lovable.dev/vite-tanstack-config` (`2.31.0`).
- **UI & Estilo:** React `19.2.0`, Tailwind CSS `4.3.5`, Radix UI, Lucide Icons.
- **Estado/Dados:** TanStack React Query `5.101.1`, Zod `4.6.7`, React Hook Form `7.71.2`.
- **Backend/Auth Client:** `@supabase/supabase-js` `^2`, `@lovable.dev/cloud-auth-js` `^1.3.0`.
- **Qualidade & Testes:** ESLint `9.32.0`, TypeScript `5.8.3` (`strict: true`, `noUncheckedIndexedAccess: true`, `exactOptionalPropertyTypes: true`), Vitest `4.1.12`, Playwright `1.66.1`.

### Integração Supabase (`src/integrations/supabase/`)
- `client.ts`: cliente browser (`VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`).
- `client.server.ts`: cliente admin (`SUPABASE_SERVICE_ROLE_KEY`, gerado automaticamente — não editar).
- `auth-middleware.ts`: middleware `requireSupabaseAuth` para server functions (`getClaims(token)` — gerado automaticamente — não editar).
- `types.ts`: reflete apenas as 5 tabelas iniciais (`audit_logs`, `organization_members`, `organizations`, `profiles`, `user_roles`), enum `organization_role` (`owner | administrator | collaborator`), e 4 RPCs (`can_manage_organization`, `create_organization`, `current_organization_ids`, `rename_organization`). Nota: `current_organization_ids` aparece como `Returns: string[]` no tipo gerado, embora no PostgreSQL retorne `SETOF uuid` (achado P1).

### Módulo de Identidade e Rotas (`src/modules/identity/`, `src/routes/`, `src/lib/`)
- `src/modules/identity/rbac.ts`: catálogo inicial com 11 papéis e 14 permissões da Fase 1, schemas Zod de convite, CRM e LGPD. Precisa evoluir para o catálogo definitivo (6 papéis globais + 13 papéis organizacionais + matriz abrangente).
- `src/modules/identity/schemas.ts`: validação de nome de organização (`createOrganizationSchema`, `renameOrganizationSchema`).
- `src/modules/identity/session.tsx` & `session-context.ts`: `SessionProvider` na raiz (`src/routes/__root.tsx`).
- `src/lib/organizations.functions.ts`: `listOrganizations`, `createOrganization`, `renameOrganization` usando `requireSupabaseAuth`. Ainda consulta `user_roles` diretamente para `canManage`.
- `src/routes/_authenticated/route.tsx`: layout protegido (`ssr: false`, redireciona para `/auth` se não autenticado).
- `src/routes/_authenticated/organizacoes.tsx`: seleção, criação e edição de nome da organização ativa.
- `src/routes/auth.tsx` e `src/routes/reset-password.tsx`: login e-mail/senha, cadastro, Google OAuth e recuperação de senha.
- `src/routes/contato.tsx`: página informativa sobre o formulário de demonstração (`crm_leads`), sem envio simulado.
- `src/lib/evora-products.ts`: define os 4 produtos do ecossistema (`platform`, `tickets`, `market`, `production`), todos marcados como em desenvolvimento/planejados.

### Pastas Protegidas (`AGENTS.md`)
- `supabase/migrations/`: inexistente no repositório (não criar nem editar).
- `drizzle/schema.ts` e `drizzle/migrations/meta/_journal.json`: presentes, protegidos por `AGENTS.md` (não editar).

---

## 4. Diagnóstico Inicial

1. O workspace corresponde ao repositório de homologação (`tjzdryjssynpxtxnsdcw`), na branch `main`, sem apontamento operacional para produção (`wcmedqcbcijaasuuiysd`).
2. `src/routeTree.gen.ts` possui modificação local de fim de linha (`CRLF/LF`) que será preservada.
3. O código atual possui fundação limpa de UI institucional, autenticação única e CRUD básico de organizações via RPC, porém o banco remoto (conforme auditoria de 27/12/2026) apresenta os defeitos estruturais **S1–S7, S9** e o plano anterior apresentava os defeitos **P1–P11**.
4. Nenhuma alteração foi aplicada ao banco remoto; todas as evoluções de schema serão especificadas em `docs/sql-proposto/` para revisão e execução posterior via fluxo autorizado do Lovable.
