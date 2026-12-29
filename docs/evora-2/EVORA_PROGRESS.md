# EVORA 2.0 — Controle de Progresso

- **Fase atual:** FASE E — Carteira, QR Code visual e check-in offline PWA (CONCLUÍDA)
- **Próxima fase recomendada:** FASE F — Assinaturas e monetização (ciclo completo de cobranças recorrentes e inadimplência)
- **Concluído:** Fases A (Auditoria), B (`COR-01`/`COR-02`), C (Rate limiting/Uploads/XSS), D (Adaptadores/Máquina de estados/Webhooks).
- **Implementado na Fase E:** QR Code visual em `/meus-ingressos`, IndexedDB (`idb-store.ts`), Service Worker (`public/sw.js`) e `wallet-offline-pwa.test.ts`.
- **Dependências externas pendentes:** Credenciais reais de pagamento (`ASAAS_*`, `MERCADOPAGO_*`, `STRIPE_*`), WhatsApp/SMTP, IA LLM externa, DNS de `www.maltaris.com.br`.
