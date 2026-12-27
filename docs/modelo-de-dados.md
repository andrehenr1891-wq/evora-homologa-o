# Modelo de Dados — EVORA (Fase 1 e Visão Multi-Fase)

Data de atualização: 27/12/2026  
Ambiente alvo: **Homologação (`tjzdryjssynpxtxnsdcw`)** — PostgreSQL 17.2.

---

## 1. Estado Real Atual no Banco de Homologação (`tjzdryjssynpxtxnsdcw`)

Conforme auditoria read-only de 27/12/2026 e schema gerado em `src/integrations/supabase/types.ts`:

| Tabela / Enum | Colunas reais atuais | Situação e Achados |
|---|---|---|
| `profiles` | `id`, `display_name`, `preferences`, `created_at` | Criada. Faltam `phone`, `updated_at` e trigger em `auth.users` (S1/P3). |
| `organizations` | `id`, `name`, `created_at`, `updated_at` | Criada. Faltam `slug` e `status`. |
| `organization_members` | `id`, `organization_id`, `user_id`, `active`, `created_at` | Criada. Falta FK `user_id -> auth.users(id)` (S5). Nota (P11): usa `active boolean`, não `status`. |
| `user_roles` | `id`, `organization_id`, `user_id`, `role` (`owner \| administrator \| collaborator`) | Criada. Sem vínculo estrutural com `organization_members` (S6); mantida em ponte temporária até descontinuação (P2/P5). |
| `audit_logs` | `id`, `organization_id`, `actor_id`, `action`, `occurred_at` | Criada. Já possui `audit_org_time_idx`. Faltam `target_type`, `target_id`, `metadata`, `organization_id` nullable e proteção de imutabilidade além da ausência de política (S4). |

**Funções existentes (`SECURITY DEFINER`, `search_path = public`):**
- `can_manage_organization(uuid)`
- `current_organization_ids()` (retorna `SETOF uuid`)
- `create_organization(text)`
- `rename_organization(uuid, text)`
- `create_signup_profile()` (sem trigger em `auth.users` — S1)

---

## 2. Modelo Alvo da Fase 1 (Especificado em `docs/sql-proposto/`)

As evoluções e novas tabelas abaixo aguardam revisão e aplicação via Lovable em homologação (`tjzdryjssynpxtxnsdcw`):

| Tabela | Finalidade | Regra Principal |
|---|---|---|
| `profiles` | Nome, telefone, preferências e datas da pessoa | Provisionada automaticamente por trigger em `auth.users`; leitura/edição própria (+ leitura `platform_admin` consolidada, P10). |
| `organizations` | Empresa, produtora ou fornecedor | `slug` único case-insensitive (nullable), `status` (`active \| suspended \| archived`). |
| `organization_members` | Vínculo pessoa ↔ organização (`active boolean`) | FK para `organizations` e `auth.users(id)`; par único `(organization_id, user_id)`. |
| `roles` | Catálogo de papéis (6 globais + 13 organizacionais) | `code` único e `scope` (`platform \| organization \| event \| self`). |
| `permissions` | Catálogo de permissões estáveis (`domain.resource.action`) | `code` único; somente leitura para autenticados. |
| `role_permissions` | Associação papel ↔ permissão | Chave primária `(role_id, permission_id)`. |
| `member_roles` | Papéis organizacionais de um membro | FK `member_id -> organization_members(id)`, `role_id -> roles(id)`. Validação de escopo (P7) impede papel `platform` ou `self`. |
| `platform_admins` | Administradores globais da plataforma EVORA | `user_id` + `role_id` (escopo `platform`), `status` (`active \| revoked`), `granted_by`, `granted_at`, `revoked_at`. Escrita restrita a `service_role`. |
| `invitations` | Convites seguros para ingresso em organização | Armazena apenas `token_hash` (SHA-256) único, expiração e uso único. |
| `invitation_roles` | Papéis delegáveis vinculados ao convite | Validação de escopo delegável no servidor. |
| `audit_logs` | Trilha de auditoria global e organizacional | `organization_id` nullable, `target_type`, `target_id`, `metadata jsonb`. Imutável para `anon`/`authenticated`; índice `audit_org_time_idx` reutilizado (P8). |
| `crm_leads` | Leads comerciais do formulário de demonstração | Entrada pública via RPC `submit_crm_lead()`; leitura/edição apenas por perfis globais autorizados. |
| `privacy_requests` | Solicitações LGPD (`access`, `correction`, `export`, `deletion`) | Titular só cria com `status = 'open'` e campos administrativos nulos (P9); tratamento apenas por equipe EVORA autorizada. |

```text
auth.users ----(trigger)----> profiles ----< organization_members >---- organizations ----< invitations
                                 |                   |                       |                |
                                 v                   v                       v                v
                          platform_admins      member_roles            audit_logs      invitation_roles
                                 |                   |                                        |
                                 +-----------------> roles <----------------------------------+
                                                     |
                                                     v
                                              role_permissions >---- permissions

crm_leads (global EVORA)      privacy_requests (titular -> profiles)
```

---

## 3. Fases Seguintes (Roadmap do Domínio)

- **Fase 2 (Eventos):** `events`, `event_categories`, `event_locations`, `event_schedules`, `event_settings`, `event_documents`, `event_tasks`, `event_task_dependencies`, `event_assignments`, `event_occurrences`, `event_status_history`.
- **Fase 3 (Orçamento e Financeiro):** `budgets`, `budget_categories`, `budget_items`, `financial_transactions`, `payable_records`, `receivable_records`, `reconciliations`.
- **Fase 4 (Fornecedores e Patrocínio):** `supplier_profiles`, `supplier_proposals`, `sponsor_profiles`, `sponsorship_contracts`.
- **Fase 5 (Ingressos e Pagamentos):** `ticket_types`, `ticket_batches`, `ticket_orders`, `order_items`, `tickets`, `participants`, `checkins`, `payment_transactions`, `payment_events`, `refunds`, `chargebacks`, `transfers`, `platform_fees`, `commissions`. Separação contábil estrita entre GMV, taxa de pagamento, receita EVORA e repasse.
- **Fase 6 (Market):** `marketplace_listings`, `marketplace_proposals`, `marketplace_orders`, `reviews`.
- **Fase 7 (Production e CRM):** `service_catalog`, `service_requests`, `crm_activities`, `crm_proposals`, `production_projects`.
- **Fase 8 (Esportes e Fotografia):** `sports_categories`, `sports_registrations`, `bib_assignments`, `kit_assignments`, `race_results`, `photo_galleries`, `photo_assets`, `photo_orders`.
- **Fase 10 (Assinaturas):** `plans`, `plan_features`, `subscriptions`, `subscription_items`, `billing_records`.

---

## 4. Regras de Integridade e Isolamento

1. Toda tabela multi-tenant deve possuir `organization_id` indexado e políticas RLS verificando vínculo ativo em `public.organization_members`.
2. Expressões RLS que consultam `public.current_organization_ids()` (que retorna `SETOF uuid`) devem usar `IN (SELECT public.current_organization_ids())`, nunca `= ANY(...)` (P1).
3. Relações entre registros tenant devem validar pertencimento à mesma organização em transações `SECURITY DEFINER`.
4. `user_roles` permanece em ponte controlada durante a Fase 1 e será descontinuada após a migração completa das consultas do frontend para `member_roles` / `has_org_permission()`.
