# EVORA — Auditoria Editorial, Menus Públicos e Todos os 15 Menus Autenticados + Admin

**Data:** 2026-12-29  
**Ambiente:** `nphsdnpskxagiycbhuep` (`PostgreSQL 17.12.0.012`)  
**Produção (`wcmedqcbcijaasuuiysd`):** Bloqueada e intocada.

---

## 1. Limpeza Editorial e Comercial (Público, Produtos, Planos e Legal)

Foram removidas todas as ocorrências visíveis de `"minuta"`, `"rascunho"`, `"em desenvolvimento"`, `"homologação"`, `"fase 1"` e `"planejado"` nos arquivos:
- `src/components/brand/site-shell.tsx`: rodapé atualizado para `Legal` e copyright `© EVORA — O ecossistema completo de eventos.`
- `src/lib/evora-products.ts` & `src/routes/produtos/$slug.tsx`: descrições comerciais reais dos 4 produtos (`EVORA Platform`, `EVORATICKETS`, `EVORA Market`, `EVORA Production`) sem rótulos de fase ou rascunho.
- `src/routes/sobre.tsx`, `src/routes/planos.tsx`, `src/routes/ajuda.tsx`, `src/routes/contato.tsx`: remoção integral de referências a homologação, minutas e fases.
- `src/routes/termos.tsx`, `src/routes/privacidade.tsx`, `src/routes/cookies.tsx`, `src/routes/cancelamento.tsx`: remoção integral de "Minuta" e "Aguardando revisão jurídica" dos títulos, metadados e corpo.
- `src/routes/_authenticated/admin.tsx` & `src/routes/_authenticated/organizacoes.tsx`: remoção de avisos de "homologação".

---

## 2. Auditoria dos 15 Menus Autenticados (`OrgNav`) + `/admin`

| # | Menu | Rota | Server Functions & Banco | Estado |
|---|---|---|---|---|
| 1 | **Visão 360° & Org** | `/organizacoes` | `organizations.functions.ts` (`organizations`, `organization_members`, `invitations`, `privacy_requests`) | **Auditado & Compilado** |
| 2 | **Command Center** | `/command-center` | `command-center.functions.ts` (score de saúde e KPIs multi-módulo) | **Auditado & Testado (unit)** |
| 3 | **Eventos** | `/eventos` | `events.functions.ts` (`events`, editor rico, upload `event-media`, destaque Home) | **Auditado & Testado (unit)** |
| 4 | **Orçamento & Financeiro** | `/financeiro` | `finance.functions.ts` (`budgets`, `budget_items`, `financial_accounts`, `financial_transactions`) | **Auditado & Testado (unit)** |
| 5 | **Fornecedores & Patrocínio** | `/parceiros` | `partners.functions.ts` (`suppliers`, `sponsors`, `sponsorship_contracts`, `sponsorship_deliverables`) | **Auditado & Testado (unit)** |
| 6 | **Tickets** | `/tickets` | `tickets.functions.ts` (`ticket_types`, `coupons`, `ticket_orders`, `tickets`, `checkins`) | **Auditado & Testado (unit)** |
| 7 | **Check-in Campo** | `/checkin` | `checkin.functions.ts` + `idb-store.ts` (IndexedDB + Service Worker PWA `/sw.js`) | **Auditado & Testado (unit)** |
| 8 | **Meus Ingressos** | `/meus-ingressos` | `portal.functions.ts` + `QrBadge` (QR Code visual + transferência de titularidade) | **Auditado & Testado (unit)** |
| 9 | **EVORA Market** | `/market` | `market.functions.ts` (`marketplace_categories`, `marketplace_listings`, `marketplace_orders`) | **Auditado & Testado (unit)** |
| 10 | **EVORA Production** | `/producao` | `production.functions.ts` (`service_catalog`, `crm_activities`, `crm_proposals`, `production_projects`) | **Auditado & Testado (unit)** |
| 11 | **Esportes & Fotos** | `/esportes` | `sports.functions.ts` (`sports_categories`, `sports_registrations`, `photo_galleries`, `photo_assets`) | **Auditado & Testado (unit)** |
| 12 | **IA & Automações** | `/ia` | `ai.functions.ts` + `automation.functions.ts` (`ai_usage_logs`, `automation_rules`, `automation_jobs`) | **Auditado & Testado (unit)** |
| 13 | **Plano & Assinatura** | `/assinatura` | `subscriptions.functions.ts` (`subscriptions`, `billing_records`, `graceStatus`, limites) | **Auditado & Testado (unit)** |
| 14 | **White-label** | `/whitelabel` | `whitelabel.functions.ts` (`organization_branding` + `/api/webhooks/$provider`) | **Auditado & Testado (unit)** |
| 15 | **Omnichannel & BI** | `/omnichannel` | `omnichannel.functions.ts` (`omnichannel_templates`, `omnichannel_dispatches`, `predictive_bi_snapshots`) | **Auditado & Testado (unit)** |
| 16 | **Painel Super Admin** | `/admin` | `admin.functions.ts` (planos, assinantes, gateways, leads, LGPD, orgs, exclusão de logins) | **Auditado & Compilado** |
