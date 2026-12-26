# Modelo de dados inicial

## Estado real atual (schema gerado em `src/integrations/supabase/types.ts`)

| Tabela / Enum | Colunas atuais | Situação |
|---|---|---|
| `profiles` | `id`, `display_name`, `preferences`, `created_at` | Criada (faltam `phone` e `updated_at`) |
| `organizations` | `id`, `name`, `created_at`, `updated_at` | Criada (faltam `slug` e `status`) |
| `organization_members` | `id`, `organization_id`, `user_id`, `active`, `created_at` | Criada |
| `user_roles` | `id`, `organization_id`, `user_id`, `role` (`owner \| administrator \| collaborator`) | Criada (enum inicial; matriz RBAC completa de 11 perfis ainda pendente) |
| `audit_logs` | `id`, `organization_id`, `actor_id`, `action`, `occurred_at` | Criada (faltam `target_type`, `target_id` e `metadata` sanitizada) |

Funções RPC atuais: `can_manage_organization`, `create_organization`, `current_organization_ids`, `rename_organization`. Políticas RLS instaladas, porém **não validadas com testes de gravação** (aguarda homologação independente).

## Fase 1: tabelas alvo ainda pendentes de migration

As tabelas abaixo compõem o desenho alvo da Fase 1 e **ainda não existem no banco atual** (devem ser aplicadas via Lovable):

| Tabela | Para que serve | Regra principal |
|---|---|---|
| `profiles` | Nome, telefone e preferências da pessoa | Uma por conta; cada pessoa edita a sua |
| `organizations` | Empresa, produtora, fornecedor | Identificador público único |
| `organization_members` | Quem participa de qual organização | Única por pessoa e organização |
| `roles` | Perfis de acesso | Lista mantida pela EVORA |
| `permissions` | Ações possíveis, como `event.publish` | Lista mantida pela EVORA |
| `role_permissions` | O que cada perfil pode fazer | Par único |
| `member_roles` | Perfis de um participante na organização | Uma pessoa pode ter mais de um |
| `platform_admins` | Quem é Master Administrator | Só o servidor grava |
| `invitations` | Convites pendentes | Guarda só o resumo criptográfico do código; expira |
| `audit_logs` | Quem fez o quê e quando | Só inclusão; ninguém edita ou apaga |
| `crm_leads` | Pedidos do formulário de demonstração | Entrada pública validada; leitura só da equipe EVORA |

```text
profiles ----< organization_members >---- organizations ----< invitations
    |                   |                        |
    |                   ^                        +----< audit_logs
platform_admins    member_roles >---- roles ----< role_permissions >---- permissions

crm_leads (pertence à EVORA, não a uma organização cliente)
```

## Fase 2: eventos

`events`, `event_categories`, `event_locations`, `event_schedules`, `event_settings`, `event_documents`, `event_tasks`, `event_task_dependencies`, `event_assignments`, `event_occurrences`, `event_status_history`.

Estados do evento: Rascunho, Em planejamento, Aguardando aprovação, Publicado, Em andamento, Concluído, Cancelado e Adiado. A mudança de estado passa por uma função no servidor, que valida a transição e grava o histórico.

## Fases seguintes

| Fase | Domínio | Tabelas do documento original |
|---|---|---|
| 3 | Orçamento e financeiro | `budgets`, `budget_categories`, `budget_items`, `financial_*`, `payable_records`, `receivable_records`, `reconciliations` |
| 4 | Fornecedores e patrocínio | `supplier_*`, `sponsor_profiles`, `sponsorship_*` |
| 5 | Ingressos e pagamentos | `ticket_*`, `order_items`, `tickets`, `participants`, `coupons`, `checkin*`, `payment_*`, `refunds`, `chargebacks`, `transfers`, `platform_fees`, `commissions` |
| 6 | Market | `marketplace_*` |
| 7 | Production e CRM | `service_*`, `crm_activities`, `crm_proposals`, `production_projects` |
| 8 | Esportes e fotografia | `sports_*`, `bib_assignments`, `kit_assignments`, `race_results`, `photo_*` |
| 10 | Assinaturas | `plans`, `plan_features`, `subscriptions`, `subscription_items`, `billing_records` |

## Regras de toda tabela

- Chave estrangeira, índice nas colunas usadas em filtro e restrição de unicidade onde a regra pede.
- `organization_id` obrigatório em dados de organização, com índice.
- `created_at` e autor; `updated_at` somente em registros mutáveis. Auditoria e eventos financeiros preservam histórico imutável.
- Arquivamento só onde o histórico importa, como em eventos e fornecedores.
- Migration versionada, com caminho de volta quando tecnicamente possível.

## Separação financeira

Cada pagamento da Fase 5 gera lançamentos distintos. O valor cheio do ingresso é GMV e nunca aparece como receita da EVORA.

```text
Compra de um ingresso (GMV)
  -> taxa do meio de pagamento
  -> taxa EVORA             = receita da EVORA
  -> valor do organizador   = valor a repassar
Reembolso e chargeback      = lançamentos próprios, ligados ao original
```

## Dicionário inicial proposto da fundação

Campos são proposta para detalhamento antes da migration; não há tabela criada nesta revisão. IDs são UUID, datas usam timestamp com fuso, e-mails normalizados, valores monetários em centavos inteiros quando entrarem no domínio financeiro.

| Entidade | Campos essenciais propostos | Relações, unicidade e escopo |
|---|---|---|
| profiles | id, display_name, phone, preferences, created_at, updated_at | id referencia identidade autenticada; leitura/edição própria, sem coluna editável de papel administrativo |
| organizations | id, slug, name, status, created_at, updated_at | slug único; acesso depende de participação ativa; propriedade verificada pela associação |
| organization_members | id, organization_id, user_id, status, created_at, updated_at | FK organização e perfil; único organization_id/user_id |
| roles | id, code, scope, description | code/scope único; catálogo controlado, sem edição pelo membro |
| permissions | id, code, description | code único por ação de domínio |
| role_permissions | role_id, permission_id | FKs; par único; administração controlada |
| member_roles | member_id, role_id | FKs; par único; validar escopo organizacional do papel |
| platform_admins | user_id, status, granted_by, granted_at | FK perfil; promoção por operação administrativa restrita, nunca pelo cadastro |
| invitations | id, organization_id, email, token_hash, invited_by, expires_at, accepted_at, status | hash único; papel concedido por vínculo de convite, não por input livre de quem aceita |
| audit_logs | id, organization_id opcional, actor_id, action, target_type, target_id, occurred_at, metadata sanitizada | Organização para ações tenant; ações globais com permissão própria; somente inclusão |
| crm_leads | id, name, email, phone, company, event_type, estimated_participants, need, privacy_notice_version, submitted_at, status | Pertence ao comercial EVORA; entrada pública validada; sem leitura pública; consentimento quando aplicável |

Papéis de convite serão modelados por relação `invitation_roles(invitation_id, role_id)` com par único ou solução equivalente justificada, refinando a contagem inicial de tabelas. Solicitações de exportação/exclusão terão entidade restrita própria (por exemplo `privacy_requests`) para requerente, tipo, estado e datas; não gravar isso como lead comercial. A estrutura final depende da validação da Fase 1.

## Sessões e comunicação

- `user_sessions`: preferir sessões do serviço de autenticação; validar expiração, saída e revogação. Criar tabela própria somente se necessária para gestão de dispositivos ou requisito não coberto, sem duplicar senhas/tokens sensíveis.
- Fase 1: modelar `notifications`, `notification_templates` e `email_logs` apenas para fluxos efetivamente usados, como convites e notificações comerciais; registrar destino, estado e referência, sem expor conteúdo ou credencial indevida.
- Fase 5: `webhook_endpoints`, `webhook_deliveries` e `payment_events` conforme o provedor; chave idempotente única, origem validada, tentativas e estado de processamento.
- Fase 5: distinguir `reconciliation_records` de evento do provedor e lançamento financeiro, evitando dupla contagem. Fase 9: registros de uso/custo de IA sem conteúdo confidencial desnecessário.

## Mapa relacional dos demais domínios

```text
organization -> events -> schedules / tasks / occurrences / documents / assignments
                  |         tasks -> task_dependencies
                  +-> budgets -> budget_items -> budget_categories
                  +-> financial_transactions -> payable / receivable / reconciliations
                  +-> supplier_proposals -> contracts / supplier_profiles / services
                  +-> sponsorship_contracts -> packages / deliverables / sponsor_profiles
                  +-> ticket_types -> ticket_batches
                  +-> ticket_orders -> order_items -> tickets -> participants / checkins
payment_transactions -> ticket_orders / marketplace_orders / photo_orders / billing_records
                     -> payment_events / refunds / chargebacks / transfers / fees / commissions
checkin_devices -> checkins / checkin_sync_logs
suppliers -> marketplace_listings -> marketplace_proposals -> marketplace_orders -> reviews
service_catalog -> service_requests -> crm_leads -> activities / proposals / production_projects
plans -> plan_features; organization -> subscriptions -> items / billing_records
user -> notifications; webhook_endpoints -> webhook_deliveries
organization / event -> photo_galleries -> photo_assets -> photo_orders
                     -> sports_categories -> sports_registrations -> bib / kit / race_results
```

## Integridade e isolamento

Relações entre registros tenant devem verificar a mesma organização, por FK composta ou validação transacional reforçada por RLS; FK simples por id não basta para impedir vínculo cruzado. Participantes e conteúdo público têm políticas próprias. Catálogos globais não recebem organization_id artificial; leads e administração EVORA são privados ao escopo da plataforma. Cada migration inclui índices de consultas, constraints, políticas, grants mínimos e testes positivos/negativos; reversão somente quando tecnicamente segura. Não apagar histórico financeiro para desfazer uma implantação.
