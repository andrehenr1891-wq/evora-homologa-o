# EVORA 2.0 — Auditoria Geral (Fase A)

**Data:** 2026-12-28  
**Ambiente Auditado:** Homologação `nphsdnpskxagiycbhuep` (`sa-east-1`, PostgreSQL `17.12.0.012`)  
**Produção (`wcmedqcbcijaasuuiysd`):** Bloqueada e intocada.  
**Commit Base:** `078fd1a` (com alterações locais não commitadas em `public/robots.txt`, `src/lib/site-config.ts`, `docs/configuracao-dominio-maltaris.md` e `M src/routeTree.gen.ts`).

---

## 1. Diagnóstico Técnico Real

A plataforma EVORA possui uma fundação sólida em **TanStack Start + React 19 + TypeScript Strict + Supabase PostgreSQL 17.12**, com **23 migrations** versionadas (`base_schema` + `00` + `A`..`W`), **52 permissões RBAC**, **61 testes unitários** em 20 arquivos e **6 testes E2E Playwright** públicos passando.

Contudo, a auditoria independente identificou **lacunas operacionais reais** que separam o estado atual (homologação funcional de núcleo) de uma operação comercial SaaS 2.0 ponta a ponta:

1. **Divergência `issued_tokens` vs `tokens`:** a RPC `create_ticket_order_and_issue` (`20261227000009_I_evora_tickets.sql:419`) retorna a chave `issued_tokens`. Em `src/routes/_authenticated/tickets.tsx:93` a leitura está correta (`res.issued_tokens`), mas em `src/lib/portal.functions.ts:138` (`checkoutPublicTicketOrder`) o tipo de retorno declara `tokens?: string[]`.
2. **Webhooks sem processamento de negócio:** `src/routes/api/webhooks/$provider.ts` valida assinatura HMAC/token em tempo constante e grava em `payment_webhook_events` (`processing_status = 'received'`), mas **não atualiza** `payment_transactions`, `ticket_orders` nem emite `tickets` após pagamento confirmado.
3. **Checkout pago e reserva de estoque:** `create_ticket_order_and_issue` fixa `'asaas'` em `payment_transactions` quando `v_total > 0`, sem adaptadores reais Asaas/Mercado Pago/Stripe, sem reserva temporária expirável de estoque e sem máquina de estados completa (reembolso/estorno/chargeback).
4. **BI Preditivo com parâmetro fixo:** `src/lib/omnichannel.functions.ts:182` envia `daysElapsed: 7` fixo para `computePredictiveForecast`, em vez de calcular a janela real a partir do histórico de vendas (`ticket_orders.created_at`).
5. **Check-in Offline (Field Operations):** `src/modules/checkin/offline.ts` implementa hash SHA-256 e avaliação local, mas sem **IndexedDB**, sem **Service Worker** dedicado e sem leitura por câmera QR integrada.
6. **White-label & Multi-domínio:** `organization_branding` persiste domínio customizado e cores, porém falta resolução dinâmica de branding por `Host` no SSR e verificação DNS automática.
7. **Omnichannel & IA:** `omnichannel_dispatches` registra `provider_unconfigured` quando faltam tokens externos (`WHATSAPP_API_TOKEN`, `RESEND_API_KEY`/`SMTP_HOST`); `ai.functions.ts` possui motor determinístico + fallback externo dependente de chave.
8. **Testes E2E autenticados:** os 6 testes E2E atuais cobrem apenas rotas públicas; não há ainda suíte E2E autenticada multi-tenant automatizada.

---

## 2. Classificação Resumida

- **A (Implementada e validada):** Fundação RBAC, `audit_logs` imutável, Organizações, Core de Eventos + Editor Rico + Bucket `event-media`, Vitrine Pública `/ingressos` + `/e/$slug` (gratuito), Planos dinâmicos & Cadastro completo (`comprador` e `organizador`).
- **B (Implementada sem validação E2E autenticada suficiente):** Orçamento/Financeiro, Fornecedores/Patrocínio, Market, Production/CRM, Esportes/Fotos, Assinaturas/Limites, Super Admin.
- **C (Parcialmente implementada):** Checkout pago/Webhooks, Carteira do Participante (sem QR visual SVG/Canvas na carteira), Check-in Offline (sem IndexedDB/SW), BI Preditivo (`daysElapsed: 7`), White-label (sem resolução por Host).
- **E (Dependente de credenciais externas):** Liquidação Asaas/Mercado Pago/Stripe, envio externo WhatsApp/E-mail, provedor generativo de IA, Google OAuth.
