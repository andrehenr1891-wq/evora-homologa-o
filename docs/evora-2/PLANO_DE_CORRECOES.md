# EVORA 2.0 — Plano de Correções Priorizado (P0–P3)

| Prioridade | ID | Problema Identificado | Correção Planejada | Fase |
|---|---|---|---|---|
| **P0** | COR-01 | `checkoutPublicTicketOrder` (`src/lib/portal.functions.ts:138`) tipa `tokens` em vez de `issued_tokens` retornado pela RPC | Alinhar contrato para `issued_tokens` e testar emissão gratuita ponta a ponta | Fase B |
| **P0** | COR-02 | `daysElapsed: 7` fixo em `src/lib/omnichannel.functions.ts:182` | Calcular dias reais decorridos a partir da primeira venda / criação do evento e separar histórico vs estimativa | Fase B / H |
| **P0** | COR-03 | Webhook `/api/webhooks/$provider` apenas registra log sem atualizar `ticket_orders` / `payment_transactions` | Criar máquina de estados e processador idempotente de confirmação/estorno | Fase D |
| **P1** | COR-04 | `create_ticket_order_and_issue` fixa `'asaas'` sem adaptador de gateway nem reserva temporária | Criar adaptadores Asaas/MP/Stripe e reserva com expiração | Fase D |
| **P1** | COR-05 | `/meus-ingressos` sem QR Code visual SVG/Canvas | Adicionar gerador QR visual seguro por ingresso individual | Fase E |
| **P1** | COR-06 | Check-in offline usa apenas `localStorage` sem IndexedDB/SW | Migrar fila e roster para IndexedDB + Service Worker PWA | Fase E |
| **P2** | COR-07 | Falta suíte E2E autenticada multi-tenant | Criar testes Playwright autenticados isolando Org A vs Org B | Fase C / M |
| **P3** | COR-08 | White-label sem resolução por `Host` e DNS verification | Implementar lookup por `Host` + verificação CNAME | Fase L |
