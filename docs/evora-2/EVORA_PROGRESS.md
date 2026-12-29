# EVORA 2.0 — Controle de Progresso

- **Fase atual:** FASE F — Assinaturas e monetização (CONCLUÍDA)
- **Próxima fase recomendada:** FASE G — Automação e omnichannel (workers de automação e fila persistente)
- **Concluído:** Fases A (Auditoria), B (`COR-01`/`COR-02`), C (Rate limiting/Uploads/XSS), D (Adaptadores/Máquina de estados/Webhooks), E (QR Code visual/IndexedDB/Service Worker PWA).
- **Implementado na Fase F:** Ciclo de vida de assinaturas, carência/inadimplência, MRR/ARR (`lifecycle.ts`), alerta em `/assinatura` e `subscriptions-lifecycle.test.ts`.
- **Dependências externas pendentes:** Credenciais reais de pagamento (`ASAAS_*`, `MERCADOPAGO_*`, `STRIPE_*`), WhatsApp/SMTP, IA LLM externa, DNS de `www.maltaris.com.br`.
