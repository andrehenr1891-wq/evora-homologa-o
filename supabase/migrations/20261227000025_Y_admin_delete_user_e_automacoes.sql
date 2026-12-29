-- ============================================================================
-- EVORA — Migration Y: Exclusão de Logins pelo Admin & Fase G (Fila de Automação e Opt-in)
-- ============================================================================

-- 1. RPC para Administrador da Plataforma excluir qualquer login (exceto o próprio)
CREATE OR REPLACE FUNCTION public.admin_delete_user_account(p_target_user_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_actor uuid := auth.uid();
BEGIN
  IF v_actor IS NULL OR NOT public.is_platform_admin() THEN
    RAISE EXCEPTION 'Acesso negado: somente Administrador da Plataforma.';
  END IF;

  IF p_target_user_id IS NULL OR p_target_user_id = v_actor THEN
    RAISE EXCEPTION 'Não é permitido excluir o próprio usuário administrador ativo.';
  END IF;

  DELETE FROM auth.users WHERE id = p_target_user_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Usuário não encontrado.';
  END IF;

  RETURN jsonb_build_object('deleted', true, 'user_id', p_target_user_id);
END;
$$;

REVOKE ALL ON FUNCTION public.admin_delete_user_account(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_delete_user_account(uuid) TO authenticated;

-- 2. Fase G: Fila persistente de jobs de automação (workers com idempotência e retentativas)
CREATE TABLE IF NOT EXISTS public.automation_jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  rule_id uuid REFERENCES public.automation_rules(id) ON DELETE SET NULL,
  trigger_event text NOT NULL CHECK (char_length(btrim(trigger_event)) BETWEEN 2 AND 120),
  idempotency_key text NOT NULL,
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  status text NOT NULL DEFAULT 'pending' CHECK (
    status IN ('pending', 'running', 'completed', 'failed', 'dead_letter')
  ),
  attempts integer NOT NULL DEFAULT 0 CHECK (attempts >= 0),
  max_attempts integer NOT NULL DEFAULT 3 CHECK (max_attempts BETWEEN 1 AND 10),
  next_run_at timestamptz NOT NULL DEFAULT now(),
  last_error text,
  created_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz,
  UNIQUE (organization_id, idempotency_key)
);

ALTER TABLE public.automation_jobs ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.automation_jobs FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON TABLE public.automation_jobs TO authenticated;
GRANT ALL ON TABLE public.automation_jobs TO service_role;

DROP POLICY IF EXISTS "automation_jobs_select" ON public.automation_jobs;
CREATE POLICY "automation_jobs_select"
  ON public.automation_jobs
  FOR SELECT TO authenticated
  USING (
    public.has_org_permission(organization_id, 'organization.view')
    OR public.is_platform_admin()
  );

DROP POLICY IF EXISTS "automation_jobs_manage" ON public.automation_jobs;
CREATE POLICY "automation_jobs_manage"
  ON public.automation_jobs
  FOR ALL TO authenticated
  USING (
    public.has_org_permission(organization_id, 'organization.update')
    OR public.is_platform_admin()
  )
  WITH CHECK (
    public.has_org_permission(organization_id, 'organization.update')
    OR public.is_platform_admin()
  );

CREATE INDEX IF NOT EXISTS idx_automation_jobs_org_status
  ON public.automation_jobs (organization_id, status, next_run_at);

-- 3. Fase G: Preferências de comunicação (Opt-in / Opt-out LGPD Omnichannel)
CREATE TABLE IF NOT EXISTS public.communication_preferences (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  contact_identifier text NOT NULL CHECK (char_length(btrim(contact_identifier)) BETWEEN 3 AND 160),
  channel text NOT NULL CHECK (channel IN ('whatsapp', 'email', 'sms', 'push')),
  opted_in boolean NOT NULL DEFAULT true,
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (organization_id, contact_identifier, channel)
);

ALTER TABLE public.communication_preferences ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.communication_preferences FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON TABLE public.communication_preferences TO authenticated;
GRANT ALL ON TABLE public.communication_preferences TO service_role;

DROP TRIGGER IF EXISTS trg_communication_preferences_updated_at ON public.communication_preferences;
CREATE TRIGGER trg_communication_preferences_updated_at
  BEFORE UPDATE ON public.communication_preferences
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

DROP POLICY IF EXISTS "communication_preferences_select" ON public.communication_preferences;
CREATE POLICY "communication_preferences_select"
  ON public.communication_preferences
  FOR SELECT TO authenticated
  USING (
    public.has_org_permission(organization_id, 'organization.view')
    OR public.is_platform_admin()
  );

DROP POLICY IF EXISTS "communication_preferences_manage" ON public.communication_preferences;
CREATE POLICY "communication_preferences_manage"
  ON public.communication_preferences
  FOR ALL TO authenticated
  USING (
    public.has_org_permission(organization_id, 'organization.update')
    OR public.is_platform_admin()
  )
  WITH CHECK (
    public.has_org_permission(organization_id, 'organization.update')
    OR public.is_platform_admin()
  );
