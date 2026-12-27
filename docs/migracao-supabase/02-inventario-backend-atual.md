# Inventário do Backend Atual — Referência Lovable Cloud

Data: 27/12/2026  
Projeto de referência: `tjzdryjssynpxtxnsdcw` (preservado e inalterado)

---

- **Banco:** PostgreSQL `17.12` (5 tabelas públicas: `organizations`, `organization_members`, `profiles`, `user_roles`, `audit_logs`; 22 colunas; 15 constraints; 11 índices; 5 funções `SECURITY DEFINER`; 6 políticas RLS; 1 enum `organization_role`; `0` registros).
- **Histórico de migrations:** `drizzle.__drizzle_migrations` vazia; `supabase_migrations` ausente.
- **Storage operacional / Edge Functions:** Nenhum implementado no código (`src/`).
- **Autenticação:** E-mail/senha, recuperação e Google OAuth via `@lovable.dev/cloud-auth-js` (`src/integrations/lovable/index.ts`).
- **Classificação:** **CONCLUÍDO E VALIDADO** (via auditoria e inspeção de código; acesso direto ao painel Lovable permanece indisponível neste workspace).
