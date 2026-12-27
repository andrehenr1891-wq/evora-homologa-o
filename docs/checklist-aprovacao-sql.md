# Checklist de Aprovação SQL — Fase 1.1

Data: 27/12/2026  
Projeto alvo: **Homologação (`tjzdryjssynpxtxnsdcw`)**

---

| Migration | Critérios Verificados na Auditoria 1.1 | Achados Críticos/Altos Restantes | Situação |
|---|---|---|---|
| **Migration 0** | Trigger `on_auth_user_created`, grants mínimos, `ALTER DEFAULT PRIVILEGES`, FK `ON DELETE RESTRICT`, trigger `audit_logs` | 0 | **Aprovada para homologação controlada** |
| **Migration A** | `phone`/`updated_at`, `slug`/`status`, `rename_organization` exige `status = 'active'`, `audit_org_time_idx` preservado (P8) | 0 | **Aprovada para homologação controlada** |
| **Migration B** | 19 papéis + 52 permissões (paridade 100% TS), `IN (SELECT current_organization_ids())` (P1), ponte `user_roles`, `can_manage_organization` exige `status = 'active'` | 0 | **Aprovada para homologação controlada** |
| **Migration C** | `platform_admins`, `has_org_permission` exige `status = 'active'`, RLS sem recursão, `bootstrap_first_platform_admin` restrito a `service_role` | 0 | **Aprovada para homologação controlada** |
| **Migration D** | `token_hash` >= 64 chars, `accept_invitation` atômica + e-mail confirmado + org ativa, hierarquia de delegação, `pg_advisory_xact_lock` anti-deadlock, `members_read` (S9) | 0 | **Aprovada para homologação controlada** |
| **Migration E** | `crm_leads` privado, `submit_crm_lead` validado, `privacy_requests` com `GRANT` por coluna + `WITH CHECK` + trigger `guard_privacy_request_fields` + auditoria | 0 | **Aprovada para homologação controlada** |

> **Condição obrigatória pós-aplicação:** Executar validação real em PostgreSQL 17.2 de homologação (`tjzdryjssynpxtxnsdcw`), regenerar `types.ts` via Lovable, e manter formulário público `/contato` desabilitado até rate limiting por IP/CAPTCHA.
