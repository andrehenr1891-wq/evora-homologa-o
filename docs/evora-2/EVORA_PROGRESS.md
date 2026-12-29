# EVORA 2.0 — Controle de Progresso

- **Fase atual:** FASE G — Automação e omnichannel (CONCLUÍDA)
- **Próxima fase recomendada:** FASE H — Command Center e BI (painel executivo consolidado)
- **Concluído:** Fases A (Auditoria), B (`COR-01`/`COR-02`), C (Rate limiting/Uploads/XSS), D (Adaptadores/Máquina de estados/Webhooks), E (QR Code visual/IndexedDB/Service Worker PWA), F (Assinaturas/Carência/MRR-ARR).
- **Implementado na Fase G + Logins:** Criação dos logins `admin@evora.com.br`, `comprador@evora.com.br` e `organizador@evora.com.br` em homologação; exclusão de logins pelo Admin (`admin_delete_user_account`); fila `automation_jobs`, `communication_preferences` e `automation-engine.test.ts`.
- **Dependências externas pendentes:** Credenciais reais de pagamento (`ASAAS_*`, `MERCADOPAGO_*`, `STRIPE_*`), WhatsApp/SMTP, IA LLM externa, DNS de `www.maltaris.com.br`.
