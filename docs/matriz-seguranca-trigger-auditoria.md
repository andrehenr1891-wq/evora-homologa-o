# Matriz de Segurança — Trigger de Auditoria (`prevent_audit_log_mutation`)

Data: 27/12/2026  
Objeto: `public.prevent_audit_log_mutation()` + `trg_audit_logs_immutable` em `public.audit_logs`

---

## 1. Correção Aplicada (Achado Crítico A)

- **Antes (vulnerável a bypass sem JWT):** `SECURITY DEFINER` com `COALESCE(..., current_user)` e bloqueio apenas `IF v_jwt_role IN ('anon', 'authenticated')`. Dentro de `SECURITY DEFINER`, `current_user` era elevado para `postgres`.
- **Depois (corrigido):** `SECURITY INVOKER` + `SET search_path = public`, exigindo:
  1. `current_user IN ('postgres', 'supabase_admin', 'service_role')` (identifica o role real do executor, imune a forja de GUC `request.jwt.*`).
  2. Se houver contexto JWT (`v_jwt_role <> ''`), `v_jwt_role = 'service_role'`.

---

## 2. Matriz de Cenários Positivos e Negativos

| Cenário | `current_user` | `request.jwt.*` role | Resultado Esperado | Motivo |
|---|---|---|---|---|
| Cliente `anon` tenta `UPDATE`/`DELETE` via PostgREST | `anon` | `'anon'` | **BLOQUEADO** | `REVOKE` + RLS + `current_user` + `v_jwt_role` |
| Cliente `authenticated` tenta `UPDATE`/`DELETE` via PostgREST | `authenticated` | `'authenticated'` | **BLOQUEADO** | `REVOKE` + RLS + `current_user` + `v_jwt_role` |
| Usuário executa `SET ROLE authenticated` no SQL sem JWT | `authenticated` | `''` | **BLOQUEADO** | `SECURITY INVOKER` expõe `current_user = 'authenticated'` |
| Usuário `authenticated` tenta forjar `SET LOCAL request.jwt.claim.role = 'service_role'` | `authenticated` | `'service_role'` | **BLOQUEADO** | `current_user` continua `'authenticated'` |
| `service_role` executa manutenção legal/LGPD via API | `service_role` | `'service_role'` | **PERMITIDO** | `current_user = 'service_role'` e `v_jwt_role = 'service_role'` |
| `postgres` ou `supabase_admin` executa manutenção no SQL Editor | `postgres` / `supabase_admin` | `''` | **PERMITIDO** | Papel administrativo do banco sem JWT de cliente |

> **Limitação explícita:** `postgres` (dono da tabela), superusuários e `service_role` mantêm capacidade técnica de manutenção ou `DISABLE TRIGGER`. Não se afirma imutabilidade física absoluta contra o proprietário do banco.
