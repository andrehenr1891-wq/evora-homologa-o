# Relatório de Isolamento A/B — Fase 1 (Gate 17)

Data: 27/12/2026  
Projeto alvo: **Homologação (`tjzdryjssynpxtxnsdcw`)**

---

- **Status:** **PENDENTE DE EXECUÇÃO EM BANCO REAL** (aguarda aplicação das Migrations 0 e A–D e autorização para criação de duas organizações e contas de teste em homologação).
- **Cobertura offline concluída:** `src/test/rbac.test.ts` comprova negação cruzada entre `org-a` e `org-b` e não escalada para permissões `platform.*`.
- **Roteiro remoto obrigatório:** 15 cenários documentados em [testes-seguranca-fase-1.md](../testes-seguranca-fase-1.md).
