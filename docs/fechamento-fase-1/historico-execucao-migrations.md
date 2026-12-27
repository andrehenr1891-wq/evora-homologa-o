# Histórico de Execução das Migrations — Fase 1 (Gate 17)

Data: 27/12/2026  
Projeto alvo: **Homologação (`tjzdryjssynpxtxnsdcw`)** — PostgreSQL **17.12**

---

| Migration | Arquivo | Bytes SQL | SHA-256 (Bloco SQL) | SHA-256 (Arquivo MD) | Status de Execução |
|---|---|---|---|---|---|
| **0 — Fundação** | `migration-00-fundacao.md` | 6634 | `b7b163c96dc6b4c07cbbd87ff6992d84b27e70a41608703fad5b590b4956c984` | `de1edba53410c19c2ab770c250e30b4a19432dedf033e280aeeacc65784498dc` | **Aguardando autorização** |
| **A — Estrutura** | `migration-A-estrutura.md` | 5861 | `f1d1f02b549df556fdb4a650c9ea92231ba2fc4ec0118f8767716f485c631900` | `5fa97907ec7782eee7829ad756e466f1d6b35643f6bd0d3f80c19daf57d01789` | **Bloqueada (aguarda 0)** |
| **B — RBAC** | `migration-B-rbac.md` | 25106 | `6ce255b1297130776369b51d34b514dbedfa4cdbcde723d46d491be96bc223c8` | `9658604ae62d10c6d3a9196ea5b5aac1a713a53369224d0d8c6403ecbbafd0f9` | **Bloqueada (aguarda A)** |
| **C — Master Admin** | `migration-C-master-admin.md` | 9148 | `555716c55d04b862ae80d510aaca2453727678e1ff6690fb8d30e8e12df46f73` | `5e1e746311f2fc8ec561dfc057ba49956939c236590ade2a65d72d1f454a0910` | **Bloqueada (aguarda B)** |
| **D — Convites** | `migration-D-convites.md` | 17615 | `f57d7744a9f6657d598dbcef7e720450496ff1edd5b590656c44222604a4a28f` | `19c6a330fef5b4450cd28a674ca59ecc00505ad3bbd220e9b750e9a8eb1bc77e` | **Bloqueada (aguarda C)** |
| **E — CRM/LGPD** | `migration-E-crm-lgpd.md` | 9766 | `24d00b5a53471fd8d25eb697cd48361d82f907d5b820675a3c68832d645da8ca` | `130d3a280366fd6e4efa8c4751549d5b94df43e707a7ec237393703f55f76eab` | **Bloqueada (aguarda D)** |
