# Relatório E2E Final — Fase 1 (Gate 17)

Data: 27/12/2026

---

## 1. Suíte Playwright Read-Only Executada (`bun run test:e2e -- --workers=1`)

- **Arquivo:** `tests/e2e/public-routes.spec.ts`
- **Resultado:** **5/5 aprovados (`5 passed` em `52.4s`)** no Chromium contra servidor local `vite dev`:
  1. Home renderiza imagem hero e sem links removidos (`/marca`, `/sistema-visual`).
  2. `/marca` e `/sistema-visual` retornam `404`.
  3. 12 rotas institucionais, de produtos e minutas legais carregam corretamente.
  4. `/organizacoes` sem sessão redireciona para `/auth`.
  5. `/reset-password` sem link de recuperação exibe orientação.

## 2. Jornadas E2E com Gravação (Pendentes)

- Cadastro real, confirmação de e-mail, login, criação/seleção de organização, convites, Master Admin, CRM e LGPD permanecem **pendentes** (aguardam aplicação das Migrations 0 e A–E em `tjzdryjssynpxtxnsdcw`).
