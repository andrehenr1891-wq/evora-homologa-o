# EVORA 2.0 — Matriz de Segurança (Fase A)

| Controle | Estado Atual | Risco | Ação Recomendada (Fase B/C) |
|---|---|---|---|
| **Isolamento de Ambientes** | Homologação `nphsdnpskxagiycbhuep`; Produção `wcmedqcbcijaasuuiysd` bloqueada | Baixo | Manter validação explícita antes de qualquer CLI remota |
| **RLS & Grants** | RLS ativo nas tabelas; `anon` restrito a catálogo/eventos publicados | Baixo | Auditar todas as policies em testes negativos automatizados |
| **Audit Logs Imutáveis** | Trigger `prevent_audit_log_mutation()` (`SECURITY INVOKER`) | Baixo | Cobrir em testes de integração no banco remoto |
| **XSS no Editor Rico** | `sanitizeEventHtml` na persistência e renderização | Baixo | Expandir testes de XSS com payloads avançados |
| **Webhooks de Pagamento** | `timingSafeEqual` + `503` sem segredo; não processa pedidos ainda | Médio | Implementar worker idempotente + máquina de estados na Fase D |
| **Rate Limiting & Antifraude** | Sem rate limit por IP/usuário em checkout e cupons | Médio | Adicionar controle de tentativas e reserva expirável (Fase D) |
| **White-label Multi-domínio** | Sem resolução por `Host` ainda | Médio | Garantir lookup estrito por `domain_verified = true` (Fase L) |
