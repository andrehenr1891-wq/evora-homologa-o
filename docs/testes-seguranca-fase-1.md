# Testes de Segurança — Fase 1

Data: 27/12/2026

---

## 1. Cobertura Executada Offline (Código e Contratos — Sem Banco Remoto)

Executados via `vitest` (`bun run test --maxWorkers=2`):
- `src/test/rbac.test.ts`:
  - Catálogo completo (6 papéis globais, 13 organizacionais, 52 permissões).
  - Isolamento Org A vs Org B e usuário multi-organização com papéis distintos.
  - Bloqueio de escalada de papel organizacional para `platform.*`.
  - Bloqueio de delegação de `platform_*`, `organization_owner` e `participant`.
- `src/test/security-phase1.test.ts`:
  - Recusa de sujeito não autenticado (`userId` vazio).
  - Convite: token inexistente, expirado, e-mail divergente, uso único (anti-replay).
  - CRM lead: rejeição de payload inválido / participantes negativos.
  - LGPD: rejeição de injeção de campos administrativos (`status`, `resolvedAt`, `resolvedBy`, `internalNotes`).
- `src/test/identity.test.ts` e `src/test/app-routing.test.tsx`:
  - Validação de entrada de organizações e proteção de rotas.

---

## 2. Roteiro de Testes em Homologação (Aguardando Execução Autorizada Pós-Migrations)

Estes testes **não foram executados** pois as migrations ainda não foram aplicadas ao banco `tjzdryjssynpxtxnsdcw`:

1. **Trigger de Cadastro (S1/P3):** Criar conta A e B -> verificar `public.profiles` criado automaticamente com `id = auth.users.id`.
2. **Isolamento A/B:** Usuário de Org A tenta `SELECT`/`UPDATE` em `organizations`, `organization_members`, `member_roles`, `invitations` e `audit_logs` da Org B -> 0 linhas / erro RLS.
3. **Convites:** Testar `create_invitation` -> `accept_invitation` -> replay -> expiração -> e-mail diferente -> revogação.
4. **Último Owner & Autoelevação:** Tentar `set_member_role` no próprio `member_id` e `revoke_member_role` no único `organization_owner`.
5. **Master Admin:** Chamar `bootstrap_first_platform_admin` como `authenticated` (falha) e duas vezes como `service_role` (segunda falha).
6. **CRM & LGPD:** Testar `submit_crm_lead` (duplicidade em < 10 min falha; `SELECT` como `anon` falha) e `privacy_requests` (titular A não lê titular B nem injeta `status = 'completed'`).
