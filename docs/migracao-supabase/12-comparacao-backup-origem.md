# Comparação Backup Extraído vs Auditoria de Origem — Fase 2A

Data (UTC): `2026-12-27T02:27:00Z`

---

| Elemento | Auditoria de Origem (`tjzdryjssynpxtxnsdcw`) | Backup Extraído (`10-schema-base-extraido.sql`) | Resultado |
|---|---|---|---|
| Tabelas | 5 | 5 (`audit_logs`, `organization_members`, `organizations`, `profiles`, `user_roles`) | **Idêntico (100%)** |
| Colunas | 22 | 22 (5 + 5 + 4 + 4 + 4) | **Idêntico (100%)** |
| Constraints | 15 | 15 (7 PK/UNIQUE + 3 CHECK + 5 FK) | **Idêntico (100%)** |
| Índices | 11 | 11 (7 implícitos + 4 explícitos) | **Idêntico (100%)** |
| Funções | 5 | 5 (`can_manage_organization`, `create_organization`, `create_signup_profile`, `current_organization_ids`, `rename_organization`) | **Idêntico (100%)** |
| Policies | 6 | 6 (`audit_read`, `members_read`, `organizations_read`, `profiles_read`, `profiles_update`, `roles_read`) | **Idêntico (100%)** |
| Triggers | Nenhum identificado | 0 | **Idêntico (100%)** |
| Dados | 0 linhas | 0 linhas (`COPY ... \.`) | **Idêntico (100%)** |
