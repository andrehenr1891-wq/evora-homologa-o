# Validação Pós-Execução — Migration 0

Data: 27/12/2026  
Status: **TODAS AS VERIFICAÇÕES PENDENTES (Migration 0 ainda não aplicada remotamente).**

---

## Consultas Read-Only para Executar Após Aplicação da Migration 0

```sql
-- 1. Confirmar trigger em auth.users
SELECT tgname, tgenabled
FROM pg_trigger
WHERE tgrelid = 'auth.users'::regclass AND tgname = 'on_auth_user_created';

-- 2. Confirmar FK organization_members -> auth.users (ON DELETE RESTRICT)
SELECT conname, confdeltype
FROM pg_constraint
WHERE conname = 'organization_members_user_id_fkey';

-- 3. Confirmar ausência de grants para anon nas 5 tabelas
SELECT grantee, table_name, privilege_type
FROM information_schema.role_table_grants
WHERE table_schema = 'public'
  AND table_name IN ('profiles', 'organizations', 'organization_members', 'user_roles', 'audit_logs')
  AND grantee IN ('PUBLIC', 'anon', 'authenticated')
ORDER BY table_name, grantee, privilege_type;

-- 4. Confirmar trigger de imutabilidade defensiva em audit_logs
SELECT tgname, tgenabled
FROM pg_trigger
WHERE tgrelid = 'public.audit_logs'::regclass AND tgname = 'trg_audit_logs_immutable';
```
