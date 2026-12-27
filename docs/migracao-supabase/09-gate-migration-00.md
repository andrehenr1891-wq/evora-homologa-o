# Gate da Migration 0 — `EVORA Homologação` (`nphsdnpskxagiycbhuep`)

Data (UTC): `2026-12-27T02:17:00Z`

---

| Critério | Situação | Evidência |
|---|---|---|
| Projeto correto e isolado | **Aprovado** | `nphsdnpskxagiycbhuep` (`sa-east-1`, distinto de `wcmedqcbcijaasuuiysd`, `tjzdryjssynpxtxnsdcw` e `qiggkqtoejfzsdywfkyv`) |
| PostgreSQL compatível | **Aprovado** | `17.12.0.012` (idêntico ao alvo da revisão) |
| Banco limpo | **Aprovado** | `0` tabelas em `public`, `0` migrations aplicadas remotamente |
| Arquivo SQL e SHA-256 | **Aprovado** | `supabase/migrations/20261227000000_00_fundacao.sql` (`6634` bytes, `b7b163c96dc6b4c07cbbd87ff6992d84b27e70a41608703fad5b590b4956c984`) |
| Segurança e rollback | **Aprovado** | `SECURITY INVOKER` em `prevent_audit_log_mutation()`, `ON DELETE RESTRICT`, grants mínimos, rollback documentado |
| Backup | **Parcial (aceito para banco vazio)** | `PGDMP` validado em tamanho/SHA-256; `pg_restore` isolado pendente |
| Autorização específica | **Pendente** | Aguardando autorização expressa do proprietário para executar Migration 0 |

## Parecer

**A — Aprovado para solicitar autorização de execução** (da **Migration 0** exclusivamente no projeto `nphsdnpskxagiycbhuep`).
