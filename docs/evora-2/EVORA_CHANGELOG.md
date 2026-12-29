# EVORA 2.0 — Changelog

## Fase J — EVORA AI Copilot & Orçamento Inteligente (2026-12-29)
- `src/modules/ai/copilot.ts`: guardrails de autorização humana obrigatória (`requiresHumanApprovalForAction`), controle de cota de tokens (`evaluateAiUsageQuota`), detecção honesta de provedor (`resolveAiProviderConfig`) e estimador paramétrico de orçamento (`generateSmartBudgetEstimate`).
- `src/test/ai-copilot-pro.test.ts`: testes unitários de guardrails, cotas e orçamento inteligente.

## Fase I — EVORA Market Pro & Production (2026-12-29)
- `src/modules/market/ranking.ts`, `src/modules/production/readiness.ts`, `src/routes/_authenticated/market.tsx`, `src/test/market-production-pro.test.ts`.

## Fase H — EVORA Command Center & Saúde Operacional (2026-12-29)
- `src/modules/analytics/command-center.ts`, `src/lib/command-center.functions.ts`, `src/routes/_authenticated/command-center.tsx`, `src/test/command-center.test.ts`.

## Fases A–G (2026-12-28–2026-12-29)
- Auditoria geral, correções P0, segurança, pagamentos/webhooks, QR Code visual + IndexedDB/PWA, assinaturas/MRR, fila de automação, logins e revisão editorial.
