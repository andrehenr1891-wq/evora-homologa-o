# EVORA 2.0 — Inventário Funcional (Fase A)

Legenda oficial:
- **A** = Implementada e validada | **B** = Implementada sem validação suficiente | **C** = Parcialmente implementada
- **D** = Interface demonstrativa | **E** = Dependente de credenciais externas | **F** = Não implementada | **G** = Com defeito/inconsistência

| Módulo | Subfuncionalidade | Classificação | Evidência / Observação Real |
|---|---|---|---|
| **Identidade & RBAC** | Auth Supabase, Sessão, 52 permissões, `audit_logs` | **A** | `src/modules/identity/rbac.ts`, Migrations `00`–`E` |
| **Organizações** | CRUD, membros, convites, troca de org | **A / B** | `src/routes/_authenticated/organizacoes.tsx` |
| **Core de Eventos** | CRUD, publicação automática, editor rico, `event-media` | **A** | `src/routes/_authenticated/eventos.tsx`, Migration `V`, `W` |
| **EVORATICKETS (Vitrine)** | `/ingressos`, filtros, `/e/$slug`, cupom público | **A** | `src/routes/ingressos.tsx`, `src/routes/e/$slug.tsx` |
| **EVORATICKETS (Gratuito)** | Emissão transacional `create_ticket_order_and_issue` | **G** | `portal.functions.ts` espera `tokens` em vez de `issued_tokens` |
| **EVORATICKETS (Pago)** | Checkout Pix/Cartão, reserva temporária, reembolso | **C / E** | `payment_transactions` cria pendente `'asaas'` sem gateway real |
| **Webhooks Pagamento** | `/api/webhooks/$provider` com HMAC-SHA256 | **C** | Grava `payment_webhook_events`, mas não processa pedido/ingresso |
| **Carteira Participante** | `/meus-ingressos`, transferência de titularidade | **C** | Falta renderização visual de QR Code e histórico detalhado |
| **Check-in Offline** | Hash SHA-256, fila local, sync RPC | **C** | Sem IndexedDB, Service Worker ou scanner de câmera |
| **Financeiro** | Orçamentos, contas, transações, break-even | **B** | Falta livro-razão imutável por compensação e exportação PDF |
| **Fornecedores & Patrocínio** | `suppliers`, `sponsors`, contratos, entregáveis | **B** | Falta portal dedicado do fornecedor e do patrocinador |
| **EVORA Market** | Listagens, pedidos, avaliações | **B** | Falta comparação avançada e score de confiabilidade antifraude |
| **EVORA Production & CRM** | Catálogo, propostas, projetos, leads | **B** | Integração básica; falta cronograma/escalas executivas |
| **Esportes & Fotografia** | Categorias, atletas, galerias, busca por peito | **B** | Falta importação de resultados em lote e entrega protegida |
| **IA & Automações** | Regras, logs de uso, análise determinística | **C / E** | Falta worker/fila persistente real; IA generativa depende de chave |
| **Omnichannel** | Templates e registros de disparo | **C / E** | Sem `WHATSAPP_API_TOKEN`/`RESEND_API_KEY` grava `provider_unconfigured` |
| **BI Preditivo** | `computePredictiveForecast` + snapshots | **G** | `daysElapsed: 7` fixo em `src/lib/omnichannel.functions.ts` |
| **White-label** | `organization_branding`, preview UI | **C** | Falta resolução por `Host` no SSR e verificação DNS real |
| **Super Admin** | Planos dinâmicos, assinaturas, gateway configs, analytics | **B** | Falta painel unificado de filas, webhooks e saúde operacional |
| **Diferenciais 2.0** | Orçamento Inteligente, Readiness Score, Digital Twin | **F** | Planejados para Fases H–L do Roadmap EVORA 2.0 |
