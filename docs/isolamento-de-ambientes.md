# EVORA — Estratégia e Comprovação de Isolamento de Ambientes

Data de revisão: 27/12/2026  
Status: **Repositório atual configurado exclusivamente para HOMOLOGAÇÃO (`tjzdryjssynpxtxnsdcw`).**

---

## 1. Identificação Oficial dos Projetos

| Ambiente | Project ID (Supabase / Lovable Cloud) | Repositório / Finalidade | Regra de Acesso |
|---|---|---|---|
| **HOMOLOGAÇÃO** | `tjzdryjssynpxtxnsdcw` | `evora-homologa-o` (este workspace, branch `main`) | Ambiente exclusivo para desenvolvimento, revisão SQL, testes automatizados e homologação controlada. |
| **PRODUÇÃO** | `wcmedqcbcijaasuuiysd` | Projeto oficial EVORA | **PROIBIDO** acessar, consultar, gravar, executar migrations ou usar credenciais neste ciclo. |

---

## 2. Evidências de Isolamento no Repositório Atual

1. `supabase/config.toml` aponta para `project_id = "tjzdryjssynpxtxnsdcw"`.
2. `.env` aponta `SUPABASE_PROJECT_ID` e `VITE_SUPABASE_PROJECT_ID` para `"tjzdryjssynpxtxnsdcw"`, com URL dedicada da instância Lovable Cloud de homologação.
3. Nenhuma referência operacional, chave ou URL do projeto de produção (`wcmedqcbcijaasuuiysd`) está configurada no código ou nas variáveis de ambiente.
4. Auditoria read-only realizada em 27/12/2026 confirmou banco PostgreSQL 17.2 (US East — Northern Virginia) com **zero registros** nas tabelas de negócio e identidade.

### Ressalva sobre `AGENTS.md`

O arquivo [AGENTS.md](../AGENTS.md) ainda contém na seção `## Environment isolation` o texto herdado do projeto de produção (*"Reserve this project for production..."*). Por força das regras de governança do projeto, `AGENTS.md` não é alterado silenciosamente; a proposta de atualização para refletir o status de homologação foi registrada em [auditoria-repositorio-fase-1.md](auditoria-repositorio-fase-1.md).

---

## 3. Conferência Obrigatória Antes de Testes com Gravação no Banco Remoto

| Item | Evidência necessária | Situação atual |
|---|---|---|
| Projetos e Lovable Cloud | `tjzdryjssynpxtxnsdcw` distinto de `wcmedqcbcijaasuuiysd` | Confirmado no código e auditoria |
| Contas e sessões | Auth URLs e OAuth Google próprios de homologação | Pendente de validação no painel Lovable |
| Dados e estrutura | Banco vazio de registros reais; migrations 0 e A–E aplicadas via Lovable | Migrations especificadas; aplicação pendente |
| Arquivos (Storage) | Buckets próprios sem referência a arquivos de produção | Pendente de conferência |
| Credenciais e conexões | `SUPABASE_SERVICE_ROLE_KEY` exclusiva de homologação | Pendente de conferência |
| E-mail | Destinatários restritos a caixas de teste autorizadas | Pendente de configuração |
| Pagamentos e automações | Cobrança real desativada; sem webhooks de produção | Não aplicável na Fase 1 |
| Liberação | Aprovação explícita de André para testes com gravação | Pendente |

---

## 4. Regras de Promoção para Produção

- **Nunca** copiar banco, contas, dados ou arquivos de teste da homologação para produção (`wcmedqcbcijaasuuiysd`).
- **Nunca** executar `supabase db push` ou alterações diretas em produção a partir deste repositório.
- Promoção ocorre exclusivamente por revisão de código/SQL aprovado, plano de rollback validado ([plano-rollback-fase-1.md](plano-rollback-fase-1.md)) e execução autorizada no projeto oficial.
