# Auditoria Read-Only do Novo Projeto (`nphsdnpskxagiycbhuep`)

Data (UTC): `2026-12-27T02:16:00Z`  
Projeto: `EVORA Homologação` (`nphsdnpskxagiycbhuep`)

---

| Verificação | Comando / Endpoint | Resultado Real Observado |
|---|---|---|
| Identidade e versão PG | `bunx supabase projects list --output json` | `nphsdnpskxagiycbhuep`, `ACTIVE_HEALTHY`, `sa-east-1`, PG `17.12.0.012` |
| Tabelas no schema `public` | `bunx supabase inspect db table-stats --remote=nphsdnpskxagiycbhuep` | `0` tabelas (banco limpo de tabelas de negócio) |
| Histórico de migrations | `bunx supabase migration list --remote=nphsdnpskxagiycbhuep` | `6` migrations locais listadas; `remote: ""` em todas (`0` aplicadas) |
| Auth | `GET /auth/v1/settings` | Ativo (`email: true`, `mailer_autoconfirm: false`, `disable_signup: false`, `google: false`) |
| Storage | `GET /storage/v1/bucket` | Ativo (`0` buckets) |

- **Conclusão:** Projeto limpo, saudável e pronto para preparação do Gate da Migration 0. Nenhuma migration aplicada.
