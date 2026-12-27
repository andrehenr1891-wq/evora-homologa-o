-- ============================================================================
-- MIGRATION A: EVOLUÇÃO DO MODELO EXISTENTE (REVISÃO FASE 1.1)
-- Ambiente alvo: tjzdryjssynpxtxnsdcw (Homologação)
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 4.1 profiles: phone e updated_at
-- ----------------------------------------------------------------------------
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS phone text,
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

REVOKE UPDATE ON public.profiles FROM authenticated;
GRANT UPDATE (display_name, phone, preferences) ON public.profiles TO authenticated;

CREATE OR REPLACE FUNCTION public.touch_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.touch_updated_at() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.touch_updated_at();

-- P10: Política única consolidada de leitura própria em profiles
DROP POLICY IF EXISTS "profiles_read_own" ON public.profiles;
DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
DROP POLICY IF EXISTS "profiles_read_self" ON public.profiles;
CREATE POLICY "profiles_read_self" ON public.profiles
  FOR SELECT TO authenticated
  USING (id = auth.uid());

-- ----------------------------------------------------------------------------
-- 4.2 organizations: slug, status e bloqueio de rename em org não ativa
-- ----------------------------------------------------------------------------
ALTER TABLE public.organizations
  ADD COLUMN IF NOT EXISTS slug text,
  ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'active';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'organizations_status_check'
      AND conrelid = 'public.organizations'::regclass
  ) THEN
    ALTER TABLE public.organizations
      ADD CONSTRAINT organizations_status_check
      CHECK (status IN ('active', 'suspended', 'archived'));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'organizations_slug_format_check'
      AND conrelid = 'public.organizations'::regclass
  ) THEN
    ALTER TABLE public.organizations
      ADD CONSTRAINT organizations_slug_format_check
      CHECK (slug IS NULL OR slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$');
  END IF;
END;
$$;

CREATE UNIQUE INDEX IF NOT EXISTS organizations_slug_unique_idx
  ON public.organizations (lower(slug))
  WHERE slug IS NOT NULL;

DROP TRIGGER IF EXISTS trg_organizations_updated_at ON public.organizations;
CREATE TRIGGER trg_organizations_updated_at
  BEFORE UPDATE ON public.organizations
  FOR EACH ROW
  EXECUTE FUNCTION public.touch_updated_at();

-- Endurecimento de rename_organization(): exige status = 'active' e grava metadados
CREATE OR REPLACE FUNCTION public.rename_organization(org uuid, org_name text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_clean_name text;
  v_org_status text;
  v_old_name text;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'unauthenticated: sessão obrigatória.';
  END IF;

  IF NOT public.can_manage_organization(org) THEN
    RAISE EXCEPTION 'forbidden: sem permissão para alterar esta organização.';
  END IF;

  SELECT name, status
  INTO v_old_name, v_org_status
  FROM public.organizations
  WHERE id = org
  FOR UPDATE;

  IF v_org_status IS NULL THEN
    RAISE EXCEPTION 'organization_not_found: organização não encontrada.';
  END IF;

  IF v_org_status <> 'active' THEN
    RAISE EXCEPTION 'organization_inactive: organização com status % não pode ser alterada.', v_org_status;
  END IF;

  v_clean_name := btrim(regexp_replace(COALESCE(org_name, ''), '[[:cntrl:]]', '', 'g'));
  IF char_length(v_clean_name) < 2 OR char_length(v_clean_name) > 120 THEN
    RAISE EXCEPTION 'invalid_organization_name: nome deve ter entre 2 e 120 caracteres.';
  END IF;

  UPDATE public.organizations
  SET name = v_clean_name
  WHERE id = org;

  INSERT INTO public.audit_logs (organization_id, actor_id, action, target_type, target_id, metadata)
  VALUES (
    org,
    v_uid,
    'organization.renamed',
    'organization',
    org::text,
    jsonb_build_object('old_name', v_old_name, 'new_name', v_clean_name)
  );
END;
$$;

REVOKE ALL ON FUNCTION public.rename_organization(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.rename_organization(uuid, text) TO authenticated;

-- ----------------------------------------------------------------------------
-- 4.3 audit_logs: auditoria global opcional + metadados + isolamento (P8)
-- ----------------------------------------------------------------------------
ALTER TABLE public.audit_logs
  ALTER COLUMN organization_id DROP NOT NULL,
  ADD COLUMN IF NOT EXISTS target_type text,
  ADD COLUMN IF NOT EXISTS target_id text,
  ADD COLUMN IF NOT EXISTS metadata jsonb NOT NULL DEFAULT '{}'::jsonb;

-- P8: Reutiliza audit_org_time_idx existente em (organization_id, occurred_at desc).
CREATE INDEX IF NOT EXISTS audit_logs_actor_occurred_idx
  ON public.audit_logs (actor_id, occurred_at DESC);

DROP POLICY IF EXISTS "audit_logs_read_org" ON public.audit_logs;
DROP POLICY IF EXISTS "Organization managers can view audit logs" ON public.audit_logs;
DROP POLICY IF EXISTS "audit_logs_read_org_managers" ON public.audit_logs;
CREATE POLICY "audit_logs_read_org_managers" ON public.audit_logs
  FOR SELECT TO authenticated
  USING (
    organization_id IS NOT NULL
    AND public.can_manage_organization(organization_id)
  );
