# Pendências e Riscos — Fase 1

Data: 27/12/2026

---

| Pendência / Risco | Responsável | Dependência | Risco | Próxima Ação | Critério de Encerramento |
|---|---|---|---|---|---|
| Aplicação da Migration 0 em `tjzdryjssynpxtxnsdcw` | Proprietário + Lovable Cloud | Autorização vinculada ao SHA-256 `b7b163c9...` | Baixo (tabelas vazias) | Executar `pacote-execucao-migration-00.md` no Lovable Cloud | `validacao-pos-migration-00.md` 100% aprovada |
| Aplicação das Migrations A–E | Proprietário + Lovable Cloud | Migration 0 validada | Médio (ordem de dependências) | Aplicar sequencialmente A -> B -> C -> D -> E | Tabelas, funções e RLS verificados em PG 17.12 |
| Verificação de backup / PITR | Proprietário | Acesso ao painel Lovable Cloud | Médio antes de dados reais | Conferir `database_export_26_12_26` e PITR | Checksum e restauração isolada comprovados |
| Atualização de `AGENTS.md` (`Environment isolation`) | Proprietário | Aprovação humana | Baixo | Aprovar edição da seção herdada | `AGENTS.md` refletindo homologação `tjzdryjssynpxtxnsdcw` |
| Testes RLS A/B e E2E com gravação | Engenharia + QA | Migrations A–E + autorização | Alto se não testado antes de produção | Executar roteiro de `testes-seguranca-fase-1.md` | 15 cenários A/B aprovados com evidência |
| Rate limiting por IP / CAPTCHA em `/contato` | Engenharia | Infraestrutura Edge / Server | Médio (spam) | Implementar antes de habilitar envio público | Teste de abuso aprovado |
