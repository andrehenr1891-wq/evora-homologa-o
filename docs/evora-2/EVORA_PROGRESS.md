# EVORA 2.0 — Controle de Progresso

- **Fase atual:** FASE H — Command Center e BI (CONCLUÍDA)
- **Próxima fase recomendada:** FASE I — Market Pro e Production
- **Concluído:** Fases A (Auditoria), B (`COR-01`/`COR-02`), C (Rate limiting/Uploads/XSS), D (Adaptadores/Máquina de estados/Webhooks), E (QR Code visual/IndexedDB/Service Worker PWA), F (Assinaturas/Carência/MRR-ARR), G (Fila persistente/Opt-in/Logins & Exclusão Admin).
- **Implementado na Fase H:** EVORA Command Center (`/command-center`), `computeEventHealthScore`, `aggregateCommandCenterOverview` e `command-center.test.ts`.
- **Dependências externas pendentes:** Credenciais reais de pagamento (`ASAAS_*`, `MERCADOPAGO_*`, `STRIPE_*`), WhatsApp/SMTP, IA LLM externa, DNS de `www.maltaris.com.br`.
