# EVORA 2.0 — Changelog

## Fase D — Checkout, Pagamentos, Webhooks e Conciliação (2026-12-28)
- `supabase/migrations/20261227000024_X_pagamentos_maquina_estados.sql`: colunas de conciliação e reserva em `ticket_orders` e `payment_transactions`, além da RPC `process_payment_webhook_event` (`service_role`).
- `src/modules/payments/adapters.ts`: máquina de estados (`canTransitionOrderStatus`, `canTransitionPaymentStatus`), capacidades por provedor (`asaas`, `mercadopago`, `stripe`) e normalizador de webhooks (`normalizeWebhookPayload`).
- `src/routes/api/webhooks/$provider.ts`: processamento idempotente de conciliação via `process_payment_webhook_event` após validação criptográfica da assinatura.
- `src/test/payments-reconciliation.test.ts`: testes unitários de máquina de estados e normalização multi-provedor.

## Fase C — Segurança e Isolamento Multi-tenant (2026-12-28)
- `src/lib/rate-limit.ts`, `src/lib/upload-validation.ts`, `src/test/security-phase-c.test.ts`, `docs/evora-2/EVORA_SECURITY_REPORT.md`.

## Fase B — Correção de Defeitos P0 (2026-12-28)
- `COR-01` (`issued_tokens`) e `COR-02` (`computeElapsedSalesDays`).

## Fase A — Auditoria e Inventário (2026-12-28)
- Documentos base em `docs/evora-2/`.
