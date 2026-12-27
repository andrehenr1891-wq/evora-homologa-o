# Configuração do Novo Projeto Supabase & Proposta de Governança

Data: 27/12/2026  
Status: **BLOQUEADO (aguardando Project Ref do novo projeto `EVORA Homologação`)**

---

## 1. Requisitos de Criação do Novo Projeto (Ação do Proprietário)

1. Criar no Supabase Dashboard um projeto dedicado (`EVORA Homologação`, PostgreSQL `17`, região compatível, ex.: `sa-east-1`).
2. **Não** usar `wcmedqcbcijaasuuiysd` (produção) nem `qiggkqtoejfzsdywfkyv` (pessoal inativo).
3. Informar o **Project Ref** para execução da auditoria read-only (Etapa 4) e preparação da CLI (`supabase link --project-ref <REF>`).
4. **Variáveis de ambiente (apenas nomes; nunca commitar valores no Git):**
   - Frontend: `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_SUPABASE_PROJECT_ID`.
   - Servidor / CLI: `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_PROJECT_ID`.
5. **Auth / OAuth:** Configurar `Site URL`, `Redirect URLs` (`/auth`, `/reset-password`) e Google OAuth (Client ID/Secret próprios) no Supabase Dashboard.

---

## 2. Proposta de Governança para `AGENTS.md` (Etapa 6 — Não Aplicada)

Atualmente, `AGENTS.md` proíbe editar `supabase/migrations/` e `src/integrations/supabase/types.ts`. Para adotar o fluxo oficial da Supabase CLI no novo projeto de homologação, propõe-se (mediante aprovação explícita do proprietário):
- Liberar `supabase/migrations/` exclusivamente para migrations SQL revisadas, com timestamp único (`YYYYMMDDHHMMSS_<nome>.sql`), SHA-256 registrado e aplicação sequencial individual (`0 -> A -> B -> C -> D -> E`).
- Proibir edição manual de migrations já aplicadas (correções exigem nova migration).
- Liberar regeneração de `src/integrations/supabase/types.ts` exclusivamente via `bunx supabase gen types typescript --project-id <HOMOLOG_REF> --schema public`.
- Manter bloqueio absoluto contra `wcmedqcbcijaasuuiysd` (produção) e `drizzle/`.
