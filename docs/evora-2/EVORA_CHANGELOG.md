# EVORA 2.0 — Changelog

## Fase L — White-label e Diferenciais Competitivos (2026-12-29)
- `src/modules/whitelabel/competitive.ts`: normalização e diagnóstico multi-domínio CNAME/TXT (`normalizeCustomDomain`), tokens CSS (`buildWhitelabelCssVars`), `computeEventReadinessScore`, simulador `simulateEventDigitalTwin` e `computeAnonymizedBenchmark`.
- `src/routes/_authenticated/whitelabel.tsx`: integração visual de diagnóstico DNS, Event Readiness Score, Digital Twin Operacional e Benchmarking Anonimizado.
- `src/test/whitelabel-competitive.test.ts`: testes unitários de multi-domínio, readiness, digital twin e benchmarking.

## Fase K — Experience, Sports & Photo (2026-12-29)
- `src/modules/sports/results.ts`: importação CSV em lote (`parseCsvSportsResults`), ranking oficial (`rankCategoryStandings`) e certificado verificável (`buildAthleteCertificateSummary`).
- `src/modules/portal/experience.ts`: agrupamento de agenda do participante (`groupParticipantAgenda`).
- `src/test/experience-sports-photo.test.ts`: testes unitários de resultados esportivos e experiência do participante.

## Fase J — EVORA AI Copilot & Orçamento Inteligente (2026-12-29)
- `src/modules/ai/copilot.ts`, `src/test/ai-copilot-pro.test.ts`.

## Fases A–I (2026-12-28–2026-12-29)
- Auditoria, correções P0, segurança, pagamentos/webhooks, QR Code visual + IndexedDB/PWA, assinaturas/MRR, fila de automação, Command Center, Market Pro, logins e revisão editorial.
