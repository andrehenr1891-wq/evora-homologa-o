# Migration 0 — Fundação e Segurança (SQL Proposto — NÃO Aplicado)

> **Status:** Proposta revisável para aplicação via Lovable no banco de **homologação** (`tjzdryjssynpxtxnsdcw`). Não executar manualmente.

---

## 1. Objetivo

Corrigir os achados estruturais **S1, S2, S3, S4, S5, P3 e P6** na fundação do banco antes da criação de novas tabelas:
1. Associar `public.create_signup_profile()` a um trigger `AFTER INSERT ON auth.users` (S1/P3).
2. Aplicar política de menor privilégio (revogar grants excessivos de `anon`, `authenticated` e `PUBLIC`) nas 5 tabelas existentes (S2/P6).
3. Configurar `ALTER DEFAULT PRIVILEGES` para o proprietário efetivo das migrations (S3).
4. Adicionar FK de `public.organization_members.user_id` para `auth.users(id)` (S5).
5. Reforçar a imutabilidade de `public.audit_logs` com revogação de DML direto + trigger protetor para `anon`/`authenticated` (S4).

---

## 2. Pré-requisitos e Dependências

- Ambiente confirmado: `tjzdryjssynpxtxnsdcw` (PostgreSQL 17.2).
- Tabelas existentes: `profiles`, `organizations`, `organization_members`, `user_roles`, `audit_logs`.
- Nenhum registro órfão em `organization_members.user_id` (auditoria de 27/12/2026 confirmou 0 registros).

---

## 3. Alterações, Funções, Grants e Políticas RLS (SQL Completo)

```sql
-- ============================================================================
-- MIGRATION 0: FUNDAÇÃO E SEGURANÇA
-- Ambiente alvo: tjzdryjssynpxtxnsdcw (Homologação)
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 3.1 Provisionamento automático de profiles (S1 / P3)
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
  -- Sanitiza metadados não confiáveis do cliente (raw_user_meta_data)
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
-- 3.2 Integridade referencial em organization_members (S5)
-- ----------------------------------------------------------------------------
-- ON DELETE CASCADE remove vínculos se a conta em auth.users for eliminada (LGPD),
-- desde que não haja bloqueio por último proprietário em operação de negócio.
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
      FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
  END IF;
END;
$$;

-- ----------------------------------------------------------------------------
-- 3.3 Política de menor privilégio nas 5 tabelas existentes (S2 / P6)
-- ----------------------------------------------------------------------------
REVOKE ALL ON TABLE
  public.profiles,
  public.organizations,
  public.organization_members,
  public.user_roles,
  public.audit_logs
FROM PUBLIC, anon, authenticated;

-- profiles: leitura e atualização própria (inserção feita exclusivamente pelo trigger)
GRANT SELECT, UPDATE (display_name, preferences) ON public.profiles TO authenticated;

-- organizations: leitura direta via RLS; criação e renomeação via RPCs SECURITY DEFINER
GRANT SELECT ON public.organizations TO authenticated;

-- organization_members: leitura via RLS; escrita exclusivamente via RPCs
GRANT SELECT ON public.organization_members TO authenticated;

-- user_roles: leitura via RLS; escrita exclusivamente via RPCs
GRANT SELECT ON public.user_roles TO authenticated;

-- audit_logs: leitura via RLS; escrita exclusivamente via RPCs / service_role
GRANT SELECT ON public.audit_logs TO authenticated;

-- service_role mantém privilégios administrativos necessários
GRANT ALL ON TABLE
  public.profiles,
  public.organizations,
  public.organization_members,
  public.user_roles,
  public.audit_logs
TO service_role;

-- ----------------------------------------------------------------------------
-- 3.4 Privilégios padrão do schema public (S3)
-- ----------------------------------------------------------------------------
-- Nota: ALTER DEFAULT PRIVILEGES afeta apenas objetos criados pelo role atual
-- (no Lovable/Supabase, migrations rodam tipicamente como postgres).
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
-- 3.5 Imutabilidade defensiva de audit_logs (S4)
-- ----------------------------------------------------------------------------
-- Limitação documentada: superusuários/postgres e service_role no mesmo banco
-- administrativo ainda podem realizar manutenção legal/LGPD quando autorizada.
-- Para anon e authenticated, além de REVOKE + RLS, o trigger bloqueia qualquer UPDATE/DELETE.
CREATE OR REPLACE FUNCTION public.prevent_audit_log_mutation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Permite manutenção explícita apenas via role administrativo de banco (postgres/service_role)
  -- quando a sessão não está atuando como cliente autenticado/anônimo PostgREST.
  IF current_setting('request.jwt.claim.role', true) IN ('anon', 'authenticated') THEN
    RAISE EXCEPTION 'audit_logs_immutable: registros de auditoria não podem ser alterados ou excluídos pelo cliente.';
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

---

## 4. Índices e Seeds

- Nenhum novo índice ou seed nesta migration (fundação de segurança sobre objetos existentes).

---

## 5. Testes de Verificação (Pós-Aplicação em Homologação)

1. Criar usuário de teste via Auth e confirmar que `public.profiles` recebeu 1 registro com `id = auth.users.id` e `display_name` sanitizado.
2. Tentar `INSERT`, `UPDATE`, `DELETE` e `TRUNCATE` diretamente em `public.audit_logs` com JWT `authenticated` e `anon` -> deve falhar por permissão SQL e/ou trigger.
3. Tentar inserir em `public.organization_members` com `user_id` inexistente em `auth.users` -> deve falhar por violação de FK.
4. Verificar em `information_schema.role_table_grants` que `anon` não possui nenhum privilégio nas 5 tabelas.

---

## 6. Critérios de Sucesso

- Trigger `on_auth_user_created` ativo em `auth.users`.
- `anon` sem grants nas 5 tabelas; `authenticated` apenas com `SELECT` (e `UPDATE(display_name, preferences)` em `profiles`).
- FK `organization_members_user_id_fkey` criada.

---

## 7. Plano de Rollback

- Remover trigger `on_auth_user_created` e `trg_audit_logs_immutable` se necessário em janela de manutenção.
- Não reverter `REVOKE` para privilégios permissivos de `anon`/`PUBLIC` em produção/homologação.
