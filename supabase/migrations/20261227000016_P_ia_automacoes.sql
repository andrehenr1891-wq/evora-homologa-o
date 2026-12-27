-- ============================================================================
-- EVORA — Migration P: Fase 9 (IA Modular e Automações)
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.ai_provider_configs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider text NOT NULL UNIQUE CHECK (provider IN ('lovable_gateway', 'gemini', 'openai')),
  model_name text NOT NULL,
  active boolean NOT NULL DEFAULT false,
  monthly_token_limit integer NOT NULL DEFAULT 500000 CHECK (monthly_token_limit > 0),
  updated_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.ai_provider_configs ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.ai_provider_configs FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.ai_provider_configs TO authenticated;
GRANT ALL ON TABLE public.ai_provider_configs TO service_role;

DROP TRIGGER IF EXISTS trg_ai_provider_configs_updated_at ON public.ai_provider_configs;
CREATE TRIGGER trg_ai_provider_configs_updated_at
  BEFORE UPDATE ON public.ai_provider_configs
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

DROP POLICY IF EXISTS "ai_provider_configs_admin" ON public.ai_provider_configs;
CREATE POLICY "ai_provider_configs_admin"
  ON public.ai_provider_configs
  FOR ALL TO authenticated
  USING (public.has_platform_permission('platform.settings.manage') OR public.is_platform_admin())
  WITH CHECK (public.has_platform_permission('platform.settings.manage'));

INSERT INTO public.ai_provider_configs (provider, model_name, active, monthly_token_limit) VALUES
  ('lovable_gateway', 'google/gemini-2.5-flash', true, 1000000),
  ('gemini', 'gemini-2.5-flash', false, 1000000),
  ('openai', 'gpt-4o-mini', false, 500000)
ON CONFLICT (provider) DO NOTHING;

CREATE TABLE IF NOT EXISTS public.ai_usage_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id),
  provider text NOT NULL,
  action_type text NOT NULL,
  status text NOT NULL CHECK (status IN ('completed', 'pending_credentials', 'failed', 'blocked_limit')),
  tokens_used integer NOT NULL DEFAULT 0 CHECK (tokens_used >= 0),
  consent_confirmed boolean NOT NULL DEFAULT false,
  approved_by_human boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS ai_usage_logs_org_idx
  ON public.ai_usage_logs (organization_id, created_at DESC);

ALTER TABLE public.ai_usage_logs ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.ai_usage_logs FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT ON TABLE public.ai_usage_logs TO authenticated;
GRANT ALL ON TABLE public.ai_usage_logs TO service_role;

DROP POLICY IF EXISTS "ai_usage_logs_select" ON public.ai_usage_logs;
CREATE POLICY "ai_usage_logs_select"
  ON public.ai_usage_logs
  FOR SELECT TO authenticated
  USING (
    public.has_org_permission(organization_id, 'events.view')
    OR public.has_platform_permission('platform.audit.view')
  );

DROP POLICY IF EXISTS "ai_usage_logs_insert" ON public.ai_usage_logs;
CREATE POLICY "ai_usage_logs_insert"
  ON public.ai_usage_logs
  FOR INSERT TO authenticated
  WITH CHECK (
    user_id = auth.uid()
    AND public.has_org_permission(organization_id, 'events.view')
  );

CREATE TABLE IF NOT EXISTS public.automation_rules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  event_id uuid REFERENCES public.events(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 2 AND 160),
  trigger_type text NOT NULL CHECK (
    trigger_type IN ('task_overdue', 'budget_threshold', 'ticket_milestone', 'sponsor_deliverable_due')
  ),
  threshold_value integer NOT NULL DEFAULT 80 CHECK (threshold_value >= 0),
  active boolean NOT NULL DEFAULT true,
  last_triggered_at timestamptz,
  created_by uuid NOT NULL REFERENCES public.profiles(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.automation_rules ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.automation_rules FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.automation_rules TO authenticated;
GRANT ALL ON TABLE public.automation_rules TO service_role;

DROP TRIGGER IF EXISTS trg_automation_rules_updated_at ON public.automation_rules;
CREATE TRIGGER trg_automation_rules_updated_at
  BEFORE UPDATE ON public.automation_rules
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

DROP POLICY IF EXISTS "automation_rules_select" ON public.automation_rules;
CREATE POLICY "automation_rules_select"
  ON public.automation_rules
  FOR SELECT TO authenticated
  USING (public.has_org_permission(organization_id, 'events.view'));

DROP POLICY IF EXISTS "automation_rules_manage" ON public.automation_rules;
CREATE POLICY "automation_rules_manage"
  ON public.automation_rules
  FOR ALL TO authenticated
  USING (public.has_org_permission(organization_id, 'events.update'))
  WITH CHECK (
    public.has_org_permission(organization_id, 'events.update')
    AND (
      event_id IS NULL OR EXISTS (
        SELECT 1 FROM public.events e
        WHERE e.id = event_id AND e.organization_id = automation_rules.organization_id
      )
    )
  );
