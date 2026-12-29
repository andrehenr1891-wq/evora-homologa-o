# EVORA 2.0 — Changelog

## Fase H — EVORA Command Center & Saúde Operacional (2026-12-29)
- `src/modules/analytics/command-center.ts`: cálculo objetivo de prontidão (`computeEventHealthScore`) e consolidação executiva multi-módulo (`aggregateCommandCenterOverview`).
- `src/lib/command-center.functions.ts`, `src/routes/_authenticated/command-center.tsx` e `src/components/layout/org-nav.tsx`: painel executivo consolidado em tempo real.
- `src/test/command-center.test.ts`: testes unitários do Command Center e pontuação de saúde.

## Fase G — Automação, Workers Persistentes & Opt-in Omnichannel (2026-12-29)
- `20261227000025_Y_admin_delete_user_e_automacoes.sql`, `20261227000026_Z_admin_delete_user_cascade_fix.sql`, `src/modules/automation/engine.ts`, `src/lib/automation.functions.ts`, `src/test/automation-engine.test.ts`.

## Fase F — Assinaturas e Monetização (2026-12-29)
- `src/modules/subscriptions/lifecycle.ts`, `src/lib/subscriptions.functions.ts`, `src/routes/_authenticated/assinatura.tsx`, `src/test/subscriptions-lifecycle.test.ts`.

## Fases A–E (2026-12-28–2026-12-29)
- Auditoria geral, correções P0 (`COR-01`, `COR-02`), segurança (rate limiting/uploads/XSS), máquina de estados de pagamentos/webhooks, QR Code visual e IndexedDB/Service Worker PWA.
