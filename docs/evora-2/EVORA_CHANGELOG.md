# EVORA 2.0 — Changelog

## Fase I — EVORA Market Pro & Production (2026-12-29)
- `src/modules/market/ranking.ts`: score de confiabilidade verificável com proteção antifraude (`computeSupplierReliabilityScore`) e comparador de propostas (`compareMarketplaceProposals`).
- `src/modules/production/readiness.ts`: resumo executivo de prontidão e taxa de entrega (`computeProductionProjectSummary`).
- `src/routes/_authenticated/market.tsx`: tabela comparativa de propostas recebidas integrada ao EVORA Market.
- `src/test/market-production-pro.test.ts`: testes unitários do comparador, score antifraude e produção executiva.

## Fase H — EVORA Command Center & Saúde Operacional (2026-12-29)
- `src/modules/analytics/command-center.ts`, `src/lib/command-center.functions.ts`, `src/routes/_authenticated/command-center.tsx`, `src/test/command-center.test.ts`.

## Fases A–G (2026-12-28–2026-12-29)
- Auditoria geral, correções P0 (`COR-01`, `COR-02`), segurança, máquina de estados de pagamentos/webhooks, QR Code visual + IndexedDB/Service Worker PWA, assinaturas/MRR, fila de automação, logins de homologação e revisão editorial comercial.
