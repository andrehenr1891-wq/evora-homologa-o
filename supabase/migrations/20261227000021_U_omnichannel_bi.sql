-- ============================================================================
-- EVORA — Migration U: Fase 15 (Omnichannel & BI Preditivo)
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.omnichannel_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  channel text NOT NULL CHECK (channel IN ('whatsapp', 'email', 'sms', 'push')),
  trigger_event text NOT NULL CHECK (
    trigger_event IN (
      'ticket_purchased',
      'event_reminder_24h',
      'sponsorship_due',
      'checkin_confirmed',
      'custom_campaign'
    )
  ),
  template_name text NOT NULL CHECK (char_length(btrim(template_name)) BETWEEN 2 AND 120),
  subject text,
  body_template text NOT NULL CHECK (char_length(btrim(body_template)) BETWEEN 5 AND 2000),
  active boolean NOT NULL DEFAULT true,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.omnichannel_templates ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.omnichannel_templates FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.omnichannel_templates TO authenticated;
GRANT ALL ON TABLE public.omnichannel_templates TO service_role;

DROP TRIGGER IF EXISTS trg_omnichannel_templates_updated_at ON public.omnichannel_templates;
CREATE TRIGGER trg_omnichannel_templates_updated_at
  BEFORE UPDATE ON public.omnichannel_templates
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

DROP POLICY IF EXISTS "omnichannel_templates_select" ON public.omnichannel_templates;
CREATE POLICY "omnichannel_templates_select"
  ON public.omnichannel_templates
  FOR SELECT TO authenticated
  USING (
    public.has_org_permission(organization_id, 'organization.view')
    OR public.is_platform_admin()
  );

DROP POLICY IF EXISTS "omnichannel_templates_manage" ON public.omnichannel_templates;
CREATE POLICY "omnichannel_templates_manage"
  ON public.omnichannel_templates
  FOR ALL TO authenticated
  USING (
    public.has_org_permission(organization_id, 'organization.update')
    OR public.is_platform_admin()
  )
  WITH CHECK (
    public.has_org_permission(organization_id, 'organization.update')
    OR public.is_platform_admin()
  );

CREATE INDEX IF NOT EXISTS idx_omnichannel_templates_org
  ON public.omnichannel_templates(organization_id, channel, active);

-- ----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.omnichannel_dispatches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  event_id uuid REFERENCES public.events(id) ON DELETE SET NULL,
  template_id uuid REFERENCES public.omnichannel_templates(id) ON DELETE SET NULL,
  channel text NOT NULL CHECK (channel IN ('whatsapp', 'email', 'sms', 'push')),
  recipient_contact text NOT NULL CHECK (char_length(btrim(recipient_contact)) BETWEEN 3 AND 160),
  rendered_preview text NOT NULL CHECK (char_length(btrim(rendered_preview)) BETWEEN 1 AND 2500),
  status text NOT NULL DEFAULT 'queued' CHECK (
    status IN ('queued', 'sent', 'failed', 'provider_unconfigured')
  ),
  provider_message_id text,
  error_message text,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.omnichannel_dispatches ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.omnichannel_dispatches FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT ON TABLE public.omnichannel_dispatches TO authenticated;
GRANT ALL ON TABLE public.omnichannel_dispatches TO service_role;

DROP POLICY IF EXISTS "omnichannel_dispatches_select" ON public.omnichannel_dispatches;
CREATE POLICY "omnichannel_dispatches_select"
  ON public.omnichannel_dispatches
  FOR SELECT TO authenticated
  USING (
    public.has_org_permission(organization_id, 'organization.view')
    OR public.is_platform_admin()
  );

DROP POLICY IF EXISTS "omnichannel_dispatches_insert" ON public.omnichannel_dispatches;
CREATE POLICY "omnichannel_dispatches_insert"
  ON public.omnichannel_dispatches
  FOR INSERT TO authenticated
  WITH CHECK (
    public.has_org_permission(organization_id, 'organization.update')
    OR public.is_platform_admin()
  );

CREATE INDEX IF NOT EXISTS idx_omnichannel_dispatches_org_created
  ON public.omnichannel_dispatches(organization_id, created_at DESC);

-- ----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.predictive_bi_snapshots (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  event_id uuid REFERENCES public.events(id) ON DELETE CASCADE,
  forecast_horizon_days integer NOT NULL DEFAULT 14 CHECK (forecast_horizon_days BETWEEN 1 AND 365),
  projected_tickets integer NOT NULL DEFAULT 0 CHECK (projected_tickets >= 0),
  projected_revenue_cents bigint NOT NULL DEFAULT 0,
  break_even_gap_cents bigint NOT NULL DEFAULT 0,
  margin_alert_level text NOT NULL DEFAULT 'healthy' CHECK (
    margin_alert_level IN ('healthy', 'attention', 'critical')
  ),
  recommendation text NOT NULL CHECK (char_length(btrim(recommendation)) BETWEEN 3 AND 1000),
  generated_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.predictive_bi_snapshots ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.predictive_bi_snapshots FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT ON TABLE public.predictive_bi_snapshots TO authenticated;
GRANT ALL ON TABLE public.predictive_bi_snapshots TO service_role;

DROP POLICY IF EXISTS "predictive_bi_snapshots_select" ON public.predictive_bi_snapshots;
CREATE POLICY "predictive_bi_snapshots_select"
  ON public.predictive_bi_snapshots
  FOR SELECT TO authenticated
  USING (
    public.has_org_permission(organization_id, 'organization.view')
    OR public.is_platform_admin()
  );

DROP POLICY IF EXISTS "predictive_bi_snapshots_insert" ON public.predictive_bi_snapshots;
CREATE POLICY "predictive_bi_snapshots_insert"
  ON public.predictive_bi_snapshots
  FOR INSERT TO authenticated
  WITH CHECK (
    public.has_org_permission(organization_id, 'organization.update')
    OR public.is_platform_admin()
  );

CREATE INDEX IF NOT EXISTS idx_predictive_bi_org_created
  ON public.predictive_bi_snapshots(organization_id, created_at DESC);
