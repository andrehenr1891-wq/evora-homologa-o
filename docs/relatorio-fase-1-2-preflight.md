# Relatório de Preflight — Fase 1.2

Data: 27/12/2026  
Projeto alvo: **Homologação (`tjzdryjssynpxtxnsdcw`)**  
Commit base: `b031a7b`

---

## 1. Verificações Executadas neste Workspace

| Item | Comando / Fonte | Resultado Observado |
|---|---|---|
| Workspace e branch | `git branch --show-current`, `git status --short` | `main`, `M src/routeTree.gen.ts` preservado |
| Remote | `git remote -v` | `https://github.com/andrehenr1891-wq/evora-homologa-o.git` |
| Identificação do projeto | `supabase/config.toml` e `.env` | `tjzdryjssynpxtxnsdcw` (sem `SUPABASE_SERVICE_ROLE_KEY` nem `DATABASE_URL`) |
| Supabase CLI | `bunx supabase projects list` | Lista apenas projeto pessoal inativo `qiggkqtoejfzsdywfkyv` (`sa-east-1`); `tjzdryjssynpxtxnsdcw` gerenciado pelo Lovable Cloud não aparece |
| Docker / PostgreSQL local | `Get-Command docker,psql` | Ausentes no workspace |

---

## 2. Verificações NÃO Executadas (Dependem de Acesso Lovable Cloud)

Como este workspace não possui credenciais administrativas (`SUPABASE_SERVICE_ROLE_KEY`, `DATABASE_URL` ou MCP Lovable conectado), as consultas read-only ao PostgreSQL 17.12 (confirmado no preflight de 27/12/2026) de `tjzdryjssynpxtxnsdcw` **não puderam ser executadas** a partir daqui.

**Consultas read-only recomendadas para o operador executar no painel SQL do Lovable Cloud (`tjzdryjssynpxtxnsdcw`) antes da Migration 0:**

```sql
SELECT current_database(), current_user, session_user, version(), now();

SELECT tablename, rowsecurity
FROM pg_tables
WHERE schemaname = 'public'
ORDER BY tablename;

SELECT routine_name, security_type
FROM information_schema.routines
WHERE routine_schema = 'public'
ORDER BY routine_name;

SELECT count(*) AS auth_users_count FROM auth.users;
SELECT count(*) AS orphan_members
FROM public.organization_members om
LEFT JOIN auth.users u ON u.id = om.user_id
WHERE u.id IS NULL;
```
