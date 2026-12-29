# EVORA 2.0 — Changelog

## Fase G — Automação, Workers Persistentes & Opt-in Omnichannel (2026-12-29)
- `20261227000025_Y_admin_delete_user_e_automacoes.sql`: tabelas `automation_jobs` (fila persistente com idempotência e dead-letter) e `communication_preferences` (opt-in/opt-out LGPD), além da RPC `admin_delete_user_account` para o Super Admin excluir logins.
- `src/lib/admin.functions.ts` e `src/routes/_authenticated/admin.tsx`: botão **Excluir Login** no painel administrativo.
- `src/modules/automation/engine.ts`, `src/lib/automation.functions.ts` e `src/test/automation-engine.test.ts`: motor de fila, backoff exponencial, dead-letter e controle de opt-out.

## Fase F — Assinaturas e Monetização (2026-12-29)
- `src/modules/subscriptions/lifecycle.ts`, `src/lib/subscriptions.functions.ts`, `src/routes/_authenticated/assinatura.tsx`, `src/test/subscriptions-lifecycle.test.ts`.

## Fase E — Carteira, QR Code Visual e Check-in Offline PWA (2026-12-29)
- `src/components/ui/qr-badge.tsx`, `src/modules/checkin/idb-store.ts`, `public/sw.js`, `src/test/wallet-offline-pwa.test.ts`.

## Fase D — Checkout, Pagamentos, Webhooks e Conciliação (2026-12-28)
- `20261227000024_X_pagamentos_maquina_estados.sql`, `src/modules/payments/adapters.ts`, `src/routes/api/webhooks/$provider.ts`.

## Fase C — Segurança e Isolamento Multi-tenant (2026-12-28)
- `src/lib/rate-limit.ts`, `src/lib/upload-validation.ts`, `src/test/security-phase-c.test.ts`.

## Fase B — Correção de Defeitos P0 (2026-12-28)
- `COR-01` (`issued_tokens`) e `COR-02` (`computeElapsedSalesDays`).

## Fase A — Auditoria e Inventário (2026-12-28)
- Documentos base em `docs/evora-2/`.
