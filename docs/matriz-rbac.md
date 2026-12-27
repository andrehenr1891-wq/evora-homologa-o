# Matriz RBAC Enterprise — EVORA

Estado: Contrato de domínio definitivo atualizado em `src/modules/identity/rbac.ts` (com testes unitários em `src/test/rbac.test.ts`). As tabelas `roles`, `permissions`, `role_permissions`, `member_roles`, `platform_admins`, `invitations` e `invitation_roles` estão especificadas em `docs/sql-proposto/` e aguardam aplicação via fluxo autorizado do Lovable no banco de homologação (`tjzdryjssynpxtxnsdcw`).

---

## 1. Princípios de Autorização

1. **Negar por padrão (Default Deny):** nenhuma ação é permitida sem permissão explícita atribuída ao papel ativo no escopo correto.
2. **Separação estrita de escopos:** papéis globais (`platform`) nunca são atribuíveis por administradores de organização; papéis organizacionais (`organization`, `event`, `self`) nunca escalam para permissões globais da plataforma.
3. **Multi-organização por usuário:** um usuário pode participar de múltiplas organizações com papéis distintos em cada uma.
4. **Fonte única de verdade:** no banco, `public.member_roles` + `public.role_permissions` + `public.platform_admins` centralizam a autorização (com ponte temporária de compatibilidade para `public.user_roles`, conforme defeitos P2/P5).
5. **Autoridade final no servidor:** ocultar menus no frontend é apenas UX; toda leitura e mutação é validada por RLS e RPCs `SECURITY DEFINER` no PostgreSQL.

---

## 2. Papéis Globais da Plataforma (`scope = 'platform'`)

Atribuídos exclusivamente via `public.platform_admins` / operação privilegiada auditada. Nunca concedidos por administradores de organização.

| Código do Papel | Descrição | Permissões Principais |
|---|---|---|
| `platform_super_admin` | Superadministrador global da plataforma EVORA | Acesso completo à governança global (`platform.*`, `crm.*`, `platform.admins.manage`, `platform.privacy.manage`) |
| `platform_administrator` | Administrador operacional da plataforma EVORA | Gestão de organizações, usuários, configurações, auditoria e privacidade (exceto `platform.admins.manage`) |
| `platform_support` | Equipe de suporte técnico e atendimento | Leitura de dashboard, organizações, usuários, eventos, auditoria e suporte LGPD (`*.view`, `platform.privacy.manage`) |
| `platform_finance` | Equipe financeira da plataforma EVORA | Visão financeira global, repasses, reembolsos e relatórios (`platform.finance.view`, `finance.*`) |
| `platform_commercial` | Equipe comercial da plataforma EVORA | Gestão de leads, contatos e pipeline comercial (`crm.*`, `platform.commercial.manage`, `platform.organizations.view`) |
| `platform_auditor` | Auditor de conformidade e segurança | Leitura irrestrita de auditoria e metadados (`platform.dashboard.view`, `platform.organizations.view`, `platform.users.view`, `platform.audit.view`, `platform.finance.view`) |

---

## 3. Papéis Organizacionais (`scope = 'organization' | 'event' | 'self'`)

| Código do Papel | Escopo | Delegável por Gestor Org? | Responsabilidade Principal |
|---|---|---|---|
| `organization_owner` | `organization` | Não (transferência controlada) | Proprietário da organização; controle total da organização, membros, papéis e todos os módulos |
| `organization_administrator` | `organization` | Sim | Administrador da organização; gere membros, papéis delegáveis e operação (sem remover/promover Owner) |
| `financial_manager` | `organization` | Sim | Gestão financeira completa da organização (`finance.*`, leitura de eventos/ingressos/pedidos) |
| `commercial_manager` | `organization` | Sim | Gestão comercial e CRM da organização (`crm.*`, leitura de eventos e marketplace) |
| `event_manager` | `event` | Sim | Gestão completa de eventos (`events.*`, visão de ingressos, equipes, produção, marketing) |
| `event_coordinator` | `event` | Sim | Coordenação operacional de eventos (`events.view`, `events.update`, `production.*`, `teams.*`) |
| `production_manager` | `event` | Sim | Gestão de produção executiva, cronogramas e entregas (`production.*`, `teams.view`, `events.view`) |
| `ticket_manager` | `event` | Sim | Gestão de lotes, ingressos, vendas, check-in e reembolsos de ingressos (`tickets.*`, `events.view`) |
| `marketing_manager` | `event` | Sim | Gestão de divulgação, campanhas e CRM de audiência (`marketing.*`, `crm.view`, `events.view`) |
| `team_manager` | `event` | Sim | Gestão de escalas, equipes e check-in operacional (`teams.*`, `organization.members.view`, `tickets.checkin.manage`) |
| `supplier_manager` | `event` | Sim | Gestão de fornecedores, prestadores e pedidos no Market (`marketplace.*`, `events.view`) |
| `collaborator` | `event` | Sim | Colaborador operacional com leitura básica e check-in (`organization.view`, `events.view`, `tickets.checkin.manage`) |
| `participant` | `self` | Não (vínculo automático/próprio) | Participante final; acesso apenas aos próprios ingressos e solicitações LGPD (`privacy.request.*`) |

*(Nota de evolução: papéis legados da primeira minuta — `master_administrator`, `financial_operator`, `supplier`, `service_provider`, `photographer`, `sponsor` — foram consolidados nos 6 papéis globais e 13 papéis organizacionais definitivos acima.)*

---

## 4. Catálogo Completo de Permissões (Códigos Estáveis)

### 4.1 Platform (`platform.*`)
- `platform.dashboard.view` — Visualizar painel executivo global
- `platform.organizations.view` — Consultar metadados globais de organizações
- `platform.organizations.manage` — Suspender, arquivar ou gerir status de organizações
- `platform.users.view` — Consultar contas e perfis em suporte/auditoria
- `platform.users.manage` — Gerir bloqueios/estados de usuários da plataforma
- `platform.settings.manage` — Alterar configurações globais da plataforma
- `platform.audit.view` — Consultar `audit_logs` globais e multi-tenant
- `platform.finance.view` — Consultar visão financeira consolidada da plataforma
- `platform.commercial.manage` — Gerir operação comercial global da EVORA
- `platform.admins.manage` — Conceder ou revogar papéis em `platform_admins`
- `platform.privacy.manage` — Analisar e concluir solicitações LGPD (`privacy_requests`)

### 4.2 Organization (`organization.*`)
- `organization.view` — Consultar dados da organização ativa
- `organization.update` — Alterar dados cadastrais da organização
- `organization.members.view` — Listar membros da organização (corrige S9)
- `organization.members.invite` — Emitir e revogar convites delegáveis
- `organization.members.manage` — Ativar, desativar ou remover membros
- `organization.roles.view` — Consultar papéis atribuídos na organização
- `organization.roles.assign` — Atribuir ou revogar papéis delegáveis de membros
- `organization.audit.view` — Consultar `audit_logs` da própria organização

### 4.3 Events (`events.*`)
- `events.view` — Visualizar eventos da organização
- `events.create` — Criar novos eventos
- `events.update` — Editar dados e programação de eventos
- `events.delete` — Excluir/arquivar eventos
- `events.publish` — Publicar ou despublicar eventos
- `events.manage` — Gestão administrativa completa de eventos

### 4.4 Finance (`finance.*`)
- `finance.view` — Visualizar lançamentos e orçamentos
- `finance.manage` — Gerir contas, categorias e lançamentos financeiros
- `finance.reports.view` — Visualizar e exportar relatórios financeiros
- `finance.refunds.manage` — Aprovar e processar reembolsos financeiros
- `finance.payouts.manage` — Gerir repasses financeiros

### 4.5 Tickets (`tickets.*`)
- `tickets.view` — Visualizar tipos, lotes e ingressos
- `tickets.create` — Criar lotes e categorias de ingressos
- `tickets.manage` — Alterar configurações e regras de ingressos
- `tickets.sales.view` — Consultar vendas e pedidos de ingressos
- `tickets.refunds.manage` — Gerir solicitações de reembolso de ingressos
- `tickets.checkin.manage` — Operar check-in e credenciamento

### 4.6 Marketplace (`marketplace.*`)
- `marketplace.view` — Consultar catálogo e fornecedores
- `marketplace.manage` — Gerir contratações e serviços do marketplace
- `marketplace.providers.manage` — Gerir cadastro e aprovação de fornecedores
- `marketplace.orders.manage` — Gerir pedidos e propostas de fornecedores

### 4.7 CRM (`crm.*`)
- `crm.view` — Visualizar pipeline comercial
- `crm.leads.view` — Consultar leads (`crm_leads`)
- `crm.leads.manage` — Qualificar e atualizar status de leads
- `crm.contacts.manage` — Gerir contatos e histórico comercial

### 4.8 Production, Teams & Marketing (`production.*`, `teams.*`, `marketing.*`)
- `production.view` — Visualizar cronogramas e demandas de produção
- `production.manage` — Gerir execução e entregas de produção
- `teams.view` — Visualizar equipes e escalas
- `teams.manage` — Gerir escalas e atribuições de equipe
- `marketing.view` — Visualizar campanhas e métricas de divulgação
- `marketing.manage` — Gerir campanhas e ativos de marketing

### 4.9 Privacy / Titular LGPD (`privacy.*`)
- `privacy.request.create` — Abrir solicitação LGPD do próprio titular
- `privacy.request.read.own` — Consultar próprias solicitações LGPD
