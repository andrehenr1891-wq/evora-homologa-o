# Validação de CRM e Privacidade (LGPD) — Fase 1

Data: 27/12/2026

---

| Módulo | Código / UI | Banco (`Migration E`) | Situação |
|---|---|---|---|
| **CRM (`crm_leads` + `submit_crm_lead`)** | `/contato` exibe apenas aviso honesto de configuração pendente (sem formulário simulado); schema `crmLeadSchema` validado em `security-phase1.test.ts` | Especificado em `migration-E-crm-lgpd.md` | **AGUARDANDO LOVABLE** (e rate limit por IP/CAPTCHA antes da abertura pública) |
| **LGPD (`privacy_requests`)** | `/privacidade` com minuta; `privacyRequestSchema.strict()` validado em `security-phase1.test.ts` | `GRANT` por coluna + `WITH CHECK` + trigger `guard_privacy_request_fields` | **AGUARDANDO LOVABLE** |
