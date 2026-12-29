# EVORA 2.0 — Changelog

## Fase E — Carteira, QR Code Visual e Check-in Offline PWA (2026-12-29)
- `src/components/ui/qr-badge.tsx` e `src/routes/_authenticated/meus-ingressos.tsx`: QR Code visual escaneável (`qrcode`) exibido por ingresso na Carteira do Participante.
- `src/modules/checkin/idb-store.ts`, `public/sw.js` e `src/routes/_authenticated/checkin.tsx`: persistência offline em **IndexedDB** (`evora-field-checkin-db`) para roster e fila de check-ins, além de **Service Worker PWA** (`evora-pwa-v1`).
- `src/test/wallet-offline-pwa.test.ts`: testes unitários de geração de QR Code e resolução de conflitos offline.

## Fase D — Checkout, Pagamentos, Webhooks e Conciliação (2026-12-28)
- `20261227000024_X_pagamentos_maquina_estados.sql`, `src/modules/payments/adapters.ts`, `src/routes/api/webhooks/$provider.ts`.

## Fase C — Segurança e Isolamento Multi-tenant (2026-12-28)
- `src/lib/rate-limit.ts`, `src/lib/upload-validation.ts`, `src/test/security-phase-c.test.ts`.

## Fase B — Correção de Defeitos P0 (2026-12-28)
- `COR-01` (`issued_tokens`) e `COR-02` (`computeElapsedSalesDays`).

## Fase A — Auditoria e Inventário (2026-12-28)
- Documentos base em `docs/evora-2/`.
