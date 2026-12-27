# Migration C — Master Admin e Governança Global (SQL Proposto — NÃO Aplicado)

> **Status:** Proposta revisável para aplicação via Lovable no banco de **homologação** (`tjzdryjssynpxtxnsdcw`). Não executar manualmente.

---

## 1. Objetivo

Implementar a tabela `public.platform_admins`, as funções centralizadas `public.is_platform_admin()`, `public.has_platform_permission(text)` e `public.has_org_permission(uuid, text)`, políticas administrativas sem recursão de RLS (P10) e o procedimento privilegiado `public.bootstrap_first_platform_admin(uuid)` com proteção contra concorrência e escalada de privilégios (P4, P6, P7).

---

## 2. Pré-requisitos e Dependências

- **Migrations 0, A e B** aplicadas.
- Papel `platform_super_admin` (`scope = 'platform'`) presente em `public.roles`.

---

## 3. Alterações, Grants, Políticas RLS e Funções (SQL Completo)

```sql
-- ============================================================================
-- MIGRATION C: MASTER ADMIN E AUTORIZAÇÃO CENTRALIZADA
-- Ambiente alvo: tjzdryjssynpxtxnsdcw (Homologação)
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 3.1 Tabela platform_admins (vinculada a profiles e roles de escopo platform)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.platform_admins (
  user_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  role_id uuid NOT NULL REFERENCES public.roles(id) ON DELETE RESTRICT,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'revoked')),
  granted_by uuid REFERENCES public.profiles(id),
  granted_at timestamptz NOT NULL DEFAULT now(),
  revoked_at timestamptz
);

-- P7: Garante que platform_admins só aceita papéis com scope = 'platform'
CREATE OR REPLACE FUNCTION public.validate_platform_admin_role_scope()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_scope text;
BEGIN
  SELECT r.scope INTO v_scope
  FROM public.roles r
  WHERE r.id = NEW.role_id;

  IF v_scope IS NULL OR v_scope <> 'platform' THEN
    RAISE EXCEPTION 'invalid_platform_role: papel deve possuir escopo platform.';
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.validate_platform_admin_role_scope() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_validate_platform_admin_role_scope ON public.platform_admins;
CREATE TRIGGER trg_validate_platform_admin_role_scope
  BEFORE INSERT OR UPDATE ON public.platform_admins
  FOR EACH ROW
  EXECUTE FUNCTION public.validate_platform_admin_role_scope();

ALTER TABLE public.platform_admins ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.platform_admins FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.platform_admins TO authenticated;
GRANT ALL ON TABLE public.platform_admins TO service_role;

-- ----------------------------------------------------------------------------
-- 3.2 Funções de autorização centralizadas (SECURITY DEFINER, P4, P5, P6)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_platform_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.platform_admins pa
    JOIN public.roles r ON r.id = pa.role_id
    WHERE pa.user_id = auth.uid()
      AND pa.status = 'active'
      AND r.scope = 'platform'
  );
$$;

REVOKE ALL ON FUNCTION public.is_platform_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_platform_admin() TO authenticated;

CREATE OR REPLACE FUNCTION public.has_platform_permission(perm_code text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.platform_admins pa
    JOIN public.roles r ON r.id = pa.role_id
    JOIN public.role_permissions rp ON rp.role_id = r.id
    JOIN public.permissions p ON p.id = rp.permission_id
    WHERE pa.user_id = auth.uid()
      AND pa.status = 'active'
      AND r.scope = 'platform'
      AND p.code = perm_code
  );
$$;

REVOKE ALL ON FUNCTION public.has_platform_permission(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_platform_permission(text) TO authenticated;

CREATE OR REPLACE FUNCTION public.has_org_permission(org uuid, perm_code text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.organization_members om
    JOIN public.member_roles mr ON mr.member_id = om.id
    JOIN public.roles r ON r.id = mr.role_id
    JOIN public.role_permissions rp ON rp.role_id = r.id
    JOIN public.permissions p ON p.id = rp.permission_id
    WHERE om.organization_id = org
      AND om.user_id = auth.uid()
      AND om.active = true
      AND r.scope IN ('organization', 'event')
      AND p.code = perm_code
  );
$$;

REVOKE ALL ON FUNCTION public.has_org_permission(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_org_permission(uuid, text) TO authenticated;

-- ----------------------------------------------------------------------------
-- 3.3 Políticas de leitura administrativa sem recursão (P10)
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "platform_admins_read_self_or_admin" ON public.platform_admins;
CREATE POLICY "platform_admins_read_self_or_admin" ON public.platform_admins
  FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.has_platform_permission('platform.admins.manage'));

-- Consolida política de profiles (P10: substitui profiles_read_self da Migration A)
DROP POLICY IF EXISTS "profiles_read_self" ON public.profiles;
DROP POLICY IF EXISTS "profiles_admin_read" ON public.profiles;
CREATE POLICY "profiles_read_self_or_platform" ON public.profiles
  FOR SELECT TO authenticated
  USING (id = auth.uid() OR public.has_platform_permission('platform.users.view'));

DROP POLICY IF EXISTS "organizations_admin_read" ON public.organizations;
CREATE POLICY "organizations_admin_read" ON public.organizations
  FOR SELECT TO authenticated
  USING (public.has_platform_permission('platform.organizations.view'));

DROP POLICY IF EXISTS "organization_members_admin_read" ON public.organization_members;
CREATE POLICY "organization_members_admin_read" ON public.organization_members
  FOR SELECT TO authenticated
  USING (public.has_platform_permission('platform.users.view'));

DROP POLICY IF EXISTS "member_roles_admin_read" ON public.member_roles;
CREATE POLICY "member_roles_admin_read" ON public.member_roles
  FOR SELECT TO authenticated
  USING (public.has_platform_permission('platform.users.view'));

DROP POLICY IF EXISTS "audit_logs_admin_read" ON public.audit_logs;
CREATE POLICY "audit_logs_admin_read" ON public.audit_logs
  FOR SELECT TO authenticated
  USING (public.has_platform_permission('platform.audit.view'));

-- ----------------------------------------------------------------------------
-- 3.4 Bootstrap seguro e único do primeiro Master Admin (exclusivo service_role)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.bootstrap_first_platform_admin(target_user_id uuid)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_super_admin_role_id uuid;
  v_user_confirmed boolean;
BEGIN
  IF target_user_id IS NULL THEN
    RAISE EXCEPTION 'invalid_argument: target_user_id é obrigatório.';
  END IF;

  -- Lock exclusivo na tabela para impedir dois bootstraps concorrentes
  LOCK TABLE public.platform_admins IN SHARE ROW EXCLUSIVE MODE;

  IF EXISTS (SELECT 1 FROM public.platform_admins) THEN
    RAISE EXCEPTION 'bootstrap_already_completed: já existe administrador global registrado.';
  END IF;

  -- Confirma conta real em auth.users com e-mail verificado
  SELECT (u.email_confirmed_at IS NOT NULL)
  INTO v_user_confirmed
  FROM auth.users u
  WHERE u.id = target_user_id;

  IF v_user_confirmed IS NULL THEN
    RAISE EXCEPTION 'user_not_found: usuário não existe em auth.users.';
  END IF;

  IF NOT v_user_confirmed THEN
    RAISE EXCEPTION 'email_not_confirmed: usuário deve possuir e-mail confirmado.';
  END IF;

  -- Exige perfil consistente
  IF NOT EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = target_user_id) THEN
    RAISE EXCEPTION 'profile_missing: usuário não possui registro em public.profiles.';
  END IF;

  SELECT r.id INTO v_super_admin_role_id
  FROM public.roles r
  WHERE r.code = 'platform_super_admin' AND r.scope = 'platform';

  IF v_super_admin_role_id IS NULL THEN
    RAISE EXCEPTION 'rbac_not_seeded: papel platform_super_admin ausente.';
  END IF;

  INSERT INTO public.platform_admins (user_id, role_id, status, granted_by)
  VALUES (target_user_id, v_super_admin_role_id, 'active', target_user_id);

  INSERT INTO public.audit_logs (
    organization_id,
    actor_id,
    action,
    target_type,
    target_id,
    metadata
  )
  VALUES (
    NULL,
    target_user_id,
    'platform_admin.bootstrapped',
    'profile',
    target_user_id::text,
    jsonb_build_object('role', 'platform_super_admin')
  );

  RETURN target_user_id;
END;
$$;

REVOKE ALL ON FUNCTION public.bootstrap_first_platform_admin(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.bootstrap_first_platform_admin(uuid) TO service_role;
```

---

## 4. Testes de Verificação

1. Usuário `authenticated` tenta chamar `bootstrap_first_platform_admin` -> deve falhar por falta de `EXECUTE`.
2. Usuário comum tenta `INSERT` ou `UPDATE` em `platform_admins` -> deve falhar por `REVOKE` + RLS.
3. Chamar `bootstrap_first_platform_admin` duas vezes via `service_role` -> segunda chamada deve falhar com `bootstrap_already_completed`.
4. Verificar que `has_platform_permission` retorna `false` para `organization_owner`.

---

## 5. Critérios de Sucesso

- Nenhuma recursão RLS nas políticas que usam `has_platform_permission()`.
- `bootstrap_first_platform_admin` executável apenas por `service_role`, com lock transacional e auditoria.

---

## 6. Plano de Rollback

- Dropar funções e `platform_admins` caso não haja dependentes das Migrations D/E aplicadas.
