# EVORA 2.0 — Controle de Progresso

- **Fase atual:** FASE B — Correção de defeitos e inconsistências (CONCLUÍDA)
- **Próxima fase recomendada:** FASE C — Segurança e isolamento multi-tenant (testes negativos de RLS, rate limiting e auditoria de uploads)
- **Testes aprovados após Fase B:** 62 testes unitários (20 arquivos, 369 assertions) + 6 E2E Playwright + `vite build` + `eslint .` + `tsc --noEmit`
- **Concluído na Fase A:** Auditoria integral e 8 documentos de diagnóstico em `docs/evora-2/`.
- **Corrigido na Fase B:** `COR-01` (`issued_tokens` alinhado no checkout público) e `COR-02` (`daysElapsed` dinâmico a partir do histórico de pedidos).
- **Dependências externas pendentes:** Credenciais de pagamento (Asaas/MP/Stripe), WhatsApp/SMTP, IA LLM externa, DNS de `www.maltaris.com.br`.
