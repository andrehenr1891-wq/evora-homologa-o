# EVORA 2.0 — Controle de Progresso

- **Fase atual:** FASE D — Checkout, pagamentos, webhooks e conciliação (CONCLUÍDA)
- **Próxima fase recomendada:** FASE E — Carteira, QR Code visual e check-in offline (IndexedDB + Service Worker PWA)
- **Concluído na Fase A:** Auditoria integral e documentos em `docs/evora-2/`.
- **Concluído na Fase B:** `COR-01` (`issued_tokens`) e `COR-02` (`daysElapsed` dinâmico).
- **Concluído na Fase C:** Rate limiting (`checkRateLimit`), validação estrita de uploads (`validateUploadFile`) e suíte negativa (`security-phase-c.test.ts`).
- **Implementado na Fase D:** Migration X (`process_payment_webhook_event`), máquina de estados, adaptadores Asaas/MP/Stripe e processamento idempotente em `/api/webhooks/$provider`.
- **Dependências externas pendentes:** Credenciais reais de pagamento (`ASAAS_*`, `MERCADOPAGO_*`, `STRIPE_*`), WhatsApp/SMTP, IA LLM externa, DNS de `www.maltaris.com.br`.
