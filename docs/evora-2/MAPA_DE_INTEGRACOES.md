# EVORA 2.0 — Mapa de Integrações (Fase A)

| Integração | Finalidade | Estado Atual | Variáveis / Credenciais Necessárias |
|---|---|---|---|
| **Supabase Auth & DB** | Identidade, Postgres 17.12, Storage | Conectado (`nphsdnpskxagiycbhuep`) | `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SERVICE_ROLE_KEY` |
| **Google OAuth** | Login social | Botão pronto em `/auth`; depende do Dashboard | Client ID + Secret no Supabase Auth |
| **Asaas / Mercado Pago / Stripe** | Checkout pago e Webhooks | Assinatura de webhook pronta (`503` sem segredo); falta adaptador de cobrança | `ASAAS_API_KEY`, `ASAAS_WEBHOOK_TOKEN`, `MERCADOPAGO_*`, `STRIPE_*` |
| **WhatsApp Business / E-mail** | Omnichannel | Templates e logs prontos (`provider_unconfigured`) | `WHATSAPP_API_TOKEN`, `RESEND_API_KEY` ou `SMTP_HOST` |
| **IA Generativa** | Copilot EVORA | Motor determinístico ativo; fallback LLM externo | `LOVABLE_API_KEY` / `GEMINI_API_KEY` / `OPENAI_API_KEY` |
| **Domínio Customizado** | `www.maltaris.com.br` e White-label | Documentado; DNS externo pendente | `CNAME` / Redirect no Registro.br / Cloudflare + Supabase Redirect URLs |
