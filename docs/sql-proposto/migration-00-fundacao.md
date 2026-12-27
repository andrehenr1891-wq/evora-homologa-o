# Migration 0 — Fundação e Segurança (SQL Proposto — NÃO Aplicado)

> **Status:** Proposta revisada e endurecida (Fase 1.2.1) para aplicação via Lovable no banco de **homologação** (`tjzdryjssynpxtxnsdcw`). Não executar manualmente.

---

## 1. Objetivo
Corrigir os achados estruturais **S1, S2, S3, S4, S5, P3 e P6** na fundação do banco antes da criação de novas tabelas:
1. Associar `public.create_signup_profile()` a um trigger `AFTER INSERT ON auth.users` (S1/P3).
2. Aplicar política de menor privilégio (revogar grants excessivos de `PUBLIC`, `anon`, `authenticated`) nas 5 tabelas existentes (S2/P6).
3. Configurar `ALTER DEFAULT PRIVILEGES` para o papel executor das migrations (`postgres`) (S3).
4. Adicionar FK de `public.organization_members.user_id` para `auth.users(id)` com `ON DELETE RESTRICT` para preservar integridade e rastreabilidade (S5).
5. Endurecer `public.audit_logs` contra mutações de `anon`/`authenticated` via `REVOKE` + RLS + trigger `trg_audit_logs_immutable` compatível com PostgREST antigo e novo (S4).

## 2. Pré-requisitos
- Projeto confirmado: `tjzdryjssynpxtxnsdcw` (PostgreSQL 17.12).
- Zero registros órfãos em `public.organization_members.user_id`.

## 3. Dependências
- Depende apenas das 5 tabelas iniciais (`profiles`, `organizations`, `organization_members`, `user_roles`, `audit_logs`) e de `auth.users`.

## 4. SQL Completo

```sql
-- ============================================================================
-- MIGRATION 0: FUNDAÇÃO E SEGURANÇA (REVISÃO FASE 1.1)
-- Ambiente alvo: tjzdryjssynpxtxnsdcw (Homologação)
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 4.1 Trigger de provisionamento automático de profiles (S1 / P3)
-- Decisão explícita: falha no trigger aborta o INSERT em auth.users (atomicidade),
-- garantindo que nunca exista usuário autenticado sem registro em public.profiles.
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.create_signup_profile()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_raw_name text;
  v_clean_name text;
BEGIN
  -- Sanitiza metadados não confiáveis enviados pelo cliente no cadastro;
  -- nunca lê ou grava papéis/permissões a partir de raw_user_meta_data.
  v_raw_name := COALESCE(
    NEW.raw_user_meta_data ->> 'display_name',
    NEW.raw_user_meta_data ->> 'full_name',
    NEW.raw_user_meta_data ->> 'name',
    ''
  );
  v_clean_name := left(regexp_replace(btrim(v_raw_name), '[[:cntrl:]]', '', 'g'), 120);

  INSERT INTO public.profiles (id, display_name, preferences)
  VALUES (NEW.id, v_clean_name, '{}'::jsonb)
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.create_signup_profile() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.create_signup_profile() TO supabase_auth_admin, postgres, service_role;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.create_signup_profile();

-- Backfill idempotente caso exista usuário em auth.users sem profile
INSERT INTO public.profiles (id, display_name, preferences)
SELECT
  u.id,
  left(regexp_replace(btrim(COALESCE(u.raw_user_meta_data ->> 'display_name', '')), '[[:cntrl:]]', '', 'g'), 120),
  '{}'::jsonb
FROM auth.users u
LEFT JOIN public.profiles p ON p.id = u.id
WHERE p.id IS NULL
ON CONFLICT (id) DO NOTHING;

-- ----------------------------------------------------------------------------
-- 4.2 Integridade referencial em organization_members (S5)
-- ON DELETE RESTRICT impede exclusão física em auth.users que deixe organizações
-- sem proprietário ou apague histórico de membros por cascata cega.
-- Exclusão de conta deve passar por rotina controlada (desativação + transferência).
-- ----------------------------------------------------------------------------
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'organization_members_user_id_fkey'
      AND conrelid = 'public.organization_members'::regclass
  ) THEN
    ALTER TABLE public.organization_members
      ADD CONSTRAINT organization_members_user_id_fkey
      FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE RESTRICT;
  END IF;
END;
$$;

-- ----------------------------------------------------------------------------
-- 4.3 Política de menor privilégio nas 5 tabelas existentes (S2 / P6)
-- ----------------------------------------------------------------------------
REVOKE ALL ON TABLE
  public.profiles,
  public.organizations,
  public.organization_members,
  public.user_roles,
  public.audit_logs
FROM PUBLIC, anon, authenticated;

GRANT SELECT, UPDATE (display_name, preferences) ON public.profiles TO authenticated;
GRANT SELECT ON TABLE
  public.organizations,
  public.organization_members,
  public.user_roles,
  public.audit_logs
TO authenticated;

GRANT ALL ON TABLE
  public.profiles,
  public.organizations,
  public.organization_members,
  public.user_roles,
  public.audit_logs
TO service_role;

-- ----------------------------------------------------------------------------
-- 4.4 Privilégios padrão do schema public (S3)
-- ----------------------------------------------------------------------------
REVOKE CREATE ON SCHEMA public FROM PUBLIC;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA public FROM PUBLIC, anon;

ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  REVOKE ALL ON TABLES FROM PUBLIC, anon, authenticated;

ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  REVOKE ALL ON FUNCTIONS FROM PUBLIC, anon, authenticated;

ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  REVOKE ALL ON SEQUENCES FROM PUBLIC, anon, authenticated;

ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  GRANT ALL ON TABLES TO service_role;

ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  GRANT ALL ON SEQUENCES TO service_role;

-- ----------------------------------------------------------------------------
-- 4.5 Proteção defensiva de audit_logs contra mutação pelo cliente (S4)
-- SECURITY INVOKER garante que current_user reflita o role real do executor,
-- impedindo bypass por elevação SECURITY DEFINER ou forja de GUC request.jwt.*.
-- Limitação documentada: postgres, supabase_admin e service_role mantêm
-- capacidade de manutenção legal/LGPD; o trigger não impede alteração por
-- superusuários/donos de tabela.
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.prevent_audit_log_mutation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  v_jwt_role text;
BEGIN
  v_jwt_role := COALESCE(
    NULLIF(current_setting('request.jwt.claim.role', true), ''),
    NULLIF(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role',
    ''
  );

  -- 1) Bloqueia qualquer role de execução não administrativo (inclusive SET ROLE sem JWT)
  IF current_user NOT IN ('postgres', 'supabase_admin', 'service_role') THEN
    RAISE EXCEPTION 'audit_logs_immutable: role % não tem permissão para alterar ou excluir audit_logs.', current_user;
  END IF;

  -- 2) Se houver contexto JWT PostgREST, exige explicitamente service_role
  IF v_jwt_role <> '' AND v_jwt_role <> 'service_role' THEN
    RAISE EXCEPTION 'audit_logs_immutable: contexto JWT % não pode alterar ou excluir audit_logs.', v_jwt_role;
  END IF;

  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  END IF;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.prevent_audit_log_mutation() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_audit_logs_immutable ON public.audit_logs;
CREATE TRIGGER trg_audit_logs_immutable
  BEFORE UPDATE OR DELETE ON public.audit_logs
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_audit_log_mutation();
```

## 5. Grants e Revokes
- `PUBLIC` e `anon`: zero privilégios nas 5 tabelas e em funções novas.
- `authenticated`: `SELECT` nas 5 tabelas (filtrado por RLS) e `UPDATE (display_name, preferences)` em `profiles`.
- `service_role`: `ALL` nas 5 tabelas.
- `supabase_auth_admin`, `postgres`, `service_role`: `EXECUTE` em `create_signup_profile()`.

## 6. RLS
- Mantém RLS habilitado nas 5 tabelas existentes.

## 7. Funções
- `public.create_signup_profile()` (`SECURITY DEFINER`, `SET search_path = public`).
- `public.prevent_audit_log_mutation()` (`SECURITY INVOKER`, `SET search_path = public`).

## 8. Triggers
- `on_auth_user_created` (`AFTER INSERT ON auth.users`).
- `trg_audit_logs_immutable` (`BEFORE UPDATE OR DELETE ON public.audit_logs`).

## 9. Índices
- Não cria novos índices nesta migration.

## 10. Seeds
- Backfill idempotente de `profiles` para contas existentes sem perfil (`ON CONFLICT (id) DO NOTHING`).

## 11. Validações
- Sanitização de `display_name` removendo caracteres de controle e truncando em 120 chars.
- Verificação de existência prévia da constraint `organization_members_user_id_fkey`.

## 12. Testes
1. Criar usuário via Auth -> verificar criação automática de `profiles` com `id = auth.users.id`.
2. Tentar `UPDATE`/`DELETE`/`INSERT` em `audit_logs` via `authenticated` e `anon` -> deve falhar.
3. Tentar inserir `organization_members` com `user_id` inexistente em `auth.users` -> deve falhar por FK.
4. Verificar compatibilidade de `create_organization()` e `rename_organization()` após `REVOKE`.

## 13. Critérios de Sucesso
- Trigger `on_auth_user_created` ativo.
- `anon` com zero grants; `authenticated` restrito ao mínimo necessário.
- FK `organization_members_user_id_fkey` (`ON DELETE RESTRICT`) criada.

## 14. Riscos
- Se `migrations` no Lovable forem executadas por role diferente de `postgres`, o `ALTER DEFAULT PRIVILEGES FOR ROLE postgres` não atingirá objetos desse outro role (conferir executor efetivo na aplicação).
- `audit_logs` não é fisicamente imutável contra `postgres`/`service_role` no mesmo banco administrativo.

## 15. Rollback
- Reexecutável com verificação prévia (`IF NOT EXISTS` / `CREATE OR REPLACE` / `DROP IF EXISTS`).
- Rollback: remover triggers `on_auth_user_created` e `trg_audit_logs_immutable`, e remover FK `organization_members_user_id_fkey` se necessário. **Não** restaurar grants amplos para `anon`/`PUBLIC`.

## 16. Pós-condições
- Fundação segura pronta para receber as Migrations A–E.
