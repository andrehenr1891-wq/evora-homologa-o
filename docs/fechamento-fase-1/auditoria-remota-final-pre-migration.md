# Auditoria Remota Final Pré-Migration (Gate 1)

Data: 27/12/2026  
Projeto alvo: **Homologação (`tjzdryjssynpxtxnsdcw`)** — PostgreSQL **17.12**

---

## 1. Situação do Acesso Remoto

- **Acesso administrativo no workspace local:** **BLOQUEADO** (ausência de `SUPABASE_SERVICE_ROLE_KEY`, `DATABASE_URL` e MCP Lovable conectado; `bunx supabase projects list` exibe apenas projeto pessoal inativo `qiggkqtoejfzsdywfkyv`, que é proibido substituir).
- **Evidência histórica mantida como referência:** Preflight anterior em `tjzdryjssynpxtxnsdcw` (PostgreSQL `17.12`, 5 tabelas iniciais vazias, 5 funções, 6 políticas, `drizzle.__drizzle_migrations` vazia).
- **Ação necessária:** Executar as consultas read-only de [relatorio-fase-1-2-preflight.md](../relatorio-fase-1-2-preflight.md) diretamente no painel SQL do Lovable Cloud (`tjzdryjssynpxtxnsdcw`) antes de aplicar a Migration 0.
