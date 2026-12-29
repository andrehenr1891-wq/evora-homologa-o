# EVORA 2.0 — Changelog

## Fase F — Assinaturas e Monetização (2026-12-29)
- `src/modules/subscriptions/lifecycle.ts`: regras de transição de assinatura (`canTransitionSubscriptionStatus`), cálculo de vencimento (`computeNextBillingDueDate`), avaliação de inadimplência e carência (`evaluateBillingGracePeriod`) e cálculo de receita recorrente (`computeSaasRecurringMetrics` — MRR/ARR).
- `src/lib/subscriptions.functions.ts` e `src/routes/_authenticated/assinatura.tsx`: exposição de `graceStatus` e alerta operacional de faturas em carência/atraso.
- `src/test/subscriptions-lifecycle.test.ts`: testes unitários do ciclo de assinatura, carência e MRR/ARR.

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
