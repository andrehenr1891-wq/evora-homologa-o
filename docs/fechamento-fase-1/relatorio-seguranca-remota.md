# Relatório de Segurança Remota — Fase 1 (Gate 17)

Data: 27/12/2026  
Projeto alvo: **Homologação (`tjzdryjssynpxtxnsdcw`)**

---

- **Status:** **PENDENTE DE EXECUÇÃO REMOTA** (migrations 0 e A–E ainda não aplicadas no banco de homologação).
- **Controles preparados e auditados estaticamente:**
  - `REVOKE ALL ... FROM PUBLIC, anon, authenticated` + grants mínimos.
  - `prevent_audit_log_mutation()` (`SECURITY INVOKER` + `current_user` + JWT).
  - `has_org_permission()` e `can_manage_organization()` exigindo `organizations.status = 'active'`.
  - `bootstrap_first_platform_admin()` restrito a `service_role` com lock exclusivo.
  - `privacy_requests` com `GRANT` por coluna + `WITH CHECK` + trigger `guard_privacy_request_fields`.
