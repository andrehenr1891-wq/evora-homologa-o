# EVORA — Auditoria Integral da Plataforma, Correções Aplicadas e Pendências para Produção

**Data da Auditoria:** 2026-12-27  
**Ambiente Homologado:** `EVORA Homologação` (`nphsdnpskxagiycbhuep`, `sa-east-1`, PostgreSQL `17.12.0.012`)  
**Produção (`wcmedqcbcijaasuuiysd`):** Isolada e intocada.

---

## 1. Deficiências Identificadas na Auditoria e Corrigidas

| Área | Deficiência Encontrada | Correção Implementada |
|---|---|---|
| **Navegação & Home (`/`)** | Faltava atalho direto para a Ticketeria na barra superior e no Hero; ausência de área de banners de eventos em destaque no início da página; texto residual de "Produtos (planejados)" no rodapé e texto de "em andamento" na seção final da Home. | Adicionada seção superior dinâmica de **Banners e Eventos em Destaque** em `src/routes/index.tsx` (alimentada por `listFeaturedPublicEvents`), atalho **"Ticketeria"** no `SiteShell` (`src/components/brand/site-shell.tsx`) e link **"Meus Ingressos"** para usuários autenticados. |
| **Página Pública de Venda de Ingressos** | `/e/` listava eventos sem busca, filtros ou preços; `/e/$slug` não possuía checkout interativo (apenas link genérico para `/auth`). | Criada a vitrine `/ingressos` (`src/routes/ingressos.tsx`) com busca por nome/cidade, filtro por categoria e faixa gratuita/paga. Atualizado `/e/$slug` (`src/routes/e/$slug.tsx`) com seleção de lote, quantidade, validação segura de cupom via RPC `validate_public_coupon`, cálculo de desconto/total e emissão transacional via `create_ticket_order_and_issue`. |
| **Cadastro do Usuário Final (Comprador)** | `/auth?mode=cadastro` exigia `companyName` obrigatório para qualquer usuário, redirecionando todos para `/organizacoes`. | Implementada seleção explícita de perfil no cadastro (`Quero comprar ingressos` vs `Quero organizar eventos`) em `src/routes/auth.tsx` com `buyerSignupSchema` e suporte a `redirectTo` para retornar ao checkout (`/e/$slug`) ou ir para `/meus-ingressos`. |
| **Schema & RLS de Destaques e Cupons** | `events` não possuía colunas de banner/destaque; `event_categories` não tinha política pública explícita para filtros anônimos; cupons não podiam ser pré-validados sem expor a tabela `coupons`. | Criada e aplicada a Migration V (`20261227000022_V_vitrine_banners_e_destaques.sql`) com `banner_url`, `featured`, `featured_order`, `featured_tagline`, política pública de leitura em `event_categories` e RPC `validate_public_coupon`. |

---

## 2. Matriz de Status dos Módulos da Plataforma

- **OPERACIONAL EM HOMOLOGAÇÃO (Banco + UI + Testes):**
  - Fundação multi-tenant, RBAC Enterprise (52 permissões), Audit Logs imutáveis e LGPD (`00`–`E`).
  - Core de Eventos, Locais, Programação, Tarefas, Documentos e Destaques (`F` + `V`).
  - Orçamento, Break-even e Fluxo de Caixa (`G`).
  - Fornecedores, Patrocinadores e Entregáveis (`H`).
  - EVORA Tickets, Cupons, QR Code, Check-in em campo e Check-in Offline PWA (`I`, `R`).
  - EVORA Market, EVORA Production & CRM, Esportes & Galeria de Fotos (`J`, `M`, `O`).
  - Planos Dinâmicos, Assinaturas, Limites por Plano e Painel Super Admin (`K`, `L`, `Q`).
  - IA & Automações, White-label & Webhooks assinados, Omnichannel & BI Preditivo (`P`, `T`, `U`).
  - Vitrine Pública (`/ingressos`), Eventos Públicos (`/e/$slug`), Carteira (`/meus-ingressos`) e Cadastro de Comprador (`/auth`).

---

## 3. O que Ainda Falta para Go-Live Comercial (Pendências Externas & Operacionais)

1. **Credenciais de Gateway de Pagamento Real (Checkout Pago):**
   - Configurar no ambiente de servidor as chaves reais (`ASAAS_API_KEY` / `ASAAS_WEBHOOK_TOKEN`, `MERCADOPAGO_ACCESS_TOKEN` / `MERCADOPAGO_WEBHOOK_SECRET`, ou `STRIPE_SECRET_KEY` / `STRIPE_WEBHOOK_SECRET`) para liquidação financeira automática de pedidos pagos (hoje o checkout transacional emite pedidos e tokens no banco e o endpoint `/api/webhooks/$provider` valida assinaturas reais retornando `503` se o segredo não estiver configurado).
2. **Provedores Externos de Omnichannel & E-mail Transacional:**
   - Configurar `RESEND_API_KEY` / `SMTP_HOST` e `WHATSAPP_API_TOKEN` para envio externo real de e-mails e mensagens WhatsApp (hoje os disparos ficam auditados com status `provider_unconfigured`).
3. **Provedor Generativo de IA (Opcional):**
   - Configurar `LOVABLE_API_KEY`, `GEMINI_API_KEY` ou `OPENAI_API_KEY` caso deseje respostas generativas além do motor determinístico local.
4. **Infraestrutura de Domínio, SSL e OAuth:**
   - Apontar domínio próprio (`evora.events` / CNAME para White-label), configurar URLs de redirecionamento e habilitar Google OAuth no Supabase Dashboard.
5. **Governança Jurídica, LGPD e Teste de Restauração:**
   - Revisão jurídica final das minutas de Termos, Privacidade, Cookies e Cancelamento (`minuta-v1`), registro de marca e validação de restore de backup antes da virada para produção.
