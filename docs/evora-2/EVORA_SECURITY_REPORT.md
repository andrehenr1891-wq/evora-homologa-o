# EVORA 2.0 — Relatório de Segurança (Fase C)

**Data:** 2026-12-28  
**Ambiente:** Homologação `nphsdnpskxagiycbhuep`  
**Produção (`wcmedqcbcijaasuuiysd`):** Bloqueada e intocada.

---

## Controles Implementados e Validados na Fase C

1. **Rate Limiting em Endpoints Críticos ([rate-limit.ts](file:///c:/Users/Poliane%20Henrique/OneDrive/Documentos/Evora/evora-homologa-o/src/lib/rate-limit.ts)):**
   - `validatePublicCoupon` limitado a 20 tentativas por minuto por evento para mitigar enumeração/força bruta de cupons.
   - `checkoutPublicTicketOrder` limitado a 10 tentativas por minuto por usuário autenticado para mitigar rajadas automatizadas.
2. **Validação Estrita de Uploads ([upload-validation.ts](file:///c:/Users/Poliane%20Henrique/OneDrive/Documentos/Evora/evora-homologa-o/src/lib/upload-validation.ts)):**
   - Bloqueio de *path traversal* (`..`, `/`, `\`, `\0`), bloqueio de SVG em uploads de imagem (prevenção contra XSS em SVG), limite de tamanho (10 MB imagens / 20 MB documentos) e allowlist estrita de MIME types.
   - Integrado em `uploadEventMediaFile` ([eventos.tsx](file:///c:/Users/Poliane%20Henrique/OneDrive/Documentos/Evora/evora-homologa-o/src/routes/_authenticated/eventos.tsx)).
3. **Proteção Open-Redirect & XSS:**
   - `isSafeRedirectPath` em `src/lib/upload-validation.ts` e `safeRedirectTarget` em `src/routes/auth.tsx` rejeitando `//`, `/\`, URLs absolutas e quebras de linha.
   - Testes negativos automatizados em [security-phase-c.test.ts](file:///c:/Users/Poliane%20Henrique/OneDrive/Documentos/Evora/evora-homologa-o/src/test/security-phase-c.test.ts).
