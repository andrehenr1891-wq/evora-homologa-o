# EVORA 2.0 — Controle de Progresso

- **Fase atual:** FASE C — Segurança e isolamento multi-tenant (CONCLUÍDA)
- **Próxima fase recomendada:** FASE D — Checkout, pagamentos, webhooks e conciliação (adaptadores Asaas/Mercado Pago/Stripe, máquina de estados e processamento real de webhooks)
- **Concluído na Fase A:** Auditoria integral e documentos em `docs/evora-2/`.
- **Concluído na Fase B:** `COR-01` (`issued_tokens`) e `COR-02` (`daysElapsed` dinâmico).
- **Implementado na Fase C:** Rate limiting (`checkRateLimit`), validação estrita de uploads (`validateUploadFile`), proteção open-redirect e suíte negativa (`security-phase-c.test.ts`).
- **Dependências externas pendentes:** Credenciais de pagamento (Asaas/MP/Stripe), WhatsApp/SMTP, IA LLM externa, DNS de `www.maltaris.com.br`.
