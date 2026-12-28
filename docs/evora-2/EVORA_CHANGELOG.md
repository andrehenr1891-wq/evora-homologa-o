# EVORA 2.0 — Changelog

## Fase C — Segurança e Isolamento Multi-tenant (2026-12-28)
- `src/lib/rate-limit.ts`: adicionado limitador de taxa em janela deslizante (`checkRateLimit`) aplicado em `validatePublicCoupon` e `checkoutPublicTicketOrder` (`src/lib/portal.functions.ts`).
- `src/lib/upload-validation.ts`: validação estrita de uploads (`validateUploadFile` bloqueando *path traversal*, SVG XSS, arquivos acima do limite e MIME types não autorizados) e `isSafeRedirectPath`, integrada em `src/routes/_authenticated/eventos.tsx`.
- `src/test/security-phase-c.test.ts` e `docs/evora-2/EVORA_SECURITY_REPORT.md`: suíte negativa de segurança e relatório de segurança.

## Fase B — Correção de Defeitos P0 (2026-12-28)
- `COR-01`: Alinhado `checkoutPublicTicketOrder` (`src/lib/portal.functions.ts`) e `src/routes/e/$slug.tsx` para consumir `issued_tokens` e exibir o status real do pedido (`paid` vs `pending_payment`) e tokens QR emitidos.
- `COR-02`: Substituído `daysElapsed: 7` fixo em `src/lib/omnichannel.functions.ts` por `computeElapsedSalesDays(...)` baseado nas datas reais de `ticket_orders` (`src/modules/omnichannel/schemas.ts`).

## Fase A — Auditoria e Inventário (2026-12-28)
- Criados os documentos de auditoria, inventário, arquitetura, segurança, integrações, plano de correções, roadmap e riscos em `docs/evora-2/`.
