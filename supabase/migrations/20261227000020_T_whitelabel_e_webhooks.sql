-- ============================================================================
-- EVORA — Migration T: Fase 14 (White-label, Multi-domínio & Webhooks)
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.organization_branding (
  organization_id uuid PRIMARY KEY REFERENCES public.organizations(id) ON DELETE CASCADE,
  custom_domain text UNIQUE CHECK (
    custom_domain IS NULL OR custom_domain ~ '^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$'
  ),
  brand_name text CHECK (brand_name IS NULL OR char_length(btrim(brand_name)) BETWEEN 2 AND 120),
  primary_color text NOT NULL DEFAULT '#06B6D4' CHECK (primary_color ~ '^#[0-9A-Fa-f]{6}$'),
  accent_color text NOT NULL DEFAULT '#2563EB' CHECK (accent_color ~ '^#[0-9A-Fa-f]{6}$'),
  logo_url text,
  domain_verified boolean NOT NULL DEFAULT false,
  whitelabel_enabled boolean NOT NULL DEFAULT false,
  updated_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.organization_branding ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.organization_branding FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON TABLE public.organization_branding TO authenticated;
GRANT ALL ON TABLE public.organization_branding TO service_role;

DROP TRIGGER IF EXISTS trg_organization_branding_updated_at ON public.organization_branding;
CREATE TRIGGER trg_organization_branding_updated_at
  BEFORE UPDATE ON public.organization_branding
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

DROP POLICY IF EXISTS "organization_branding_select" ON public.organization_branding;
CREATE POLICY "organization_branding_select"
  ON public.organization_branding
  FOR SELECT TO authenticated
  USING (
    public.has_org_permission(organization_id, 'organization.view')
    OR public.is_platform_admin()
  );

DROP POLICY IF EXISTS "organization_branding_manage" ON public.organization_branding;
CREATE POLICY "organization_branding_manage"
  ON public.organization_branding
  FOR ALL TO authenticated
  USING (
    public.has_org_permission(organization_id, 'organization.update')
    OR public.has_platform_permission('platform.organizations.manage')
  )
  WITH CHECK (
    public.has_org_permission(organization_id, 'organization.update')
    OR public.has_platform_permission('platform.organizations.manage')
  );

CREATE TABLE IF NOT EXISTS public.payment_webhook_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider text NOT NULL CHECK (provider IN ('asaas', 'mercadopago', 'stripe')),
  external_event_id text NOT NULL,
  event_type text NOT NULL,
  signature_valid boolean NOT NULL DEFAULT false,
  processing_status text NOT NULL DEFAULT 'received' CHECK (
    processing_status IN ('received', 'processed', 'ignored_duplicate', 'rejected_signature', 'failed')
  ),
  payload_summary jsonb NOT NULL DEFAULT '{}'::jsonb,
  error_message text,
  received_at timestamptz NOT NULL DEFAULT now(),
  processed_at timestamptz,
  CONSTRAINT payment_webhook_provider_ext_unique UNIQUE (provider, external_event_id)
);

CREATE INDEX IF NOT EXISTS payment_webhook_events_status_idx
  ON public.payment_webhook_events (provider, processing_status, received_at DESC);

ALTER TABLE public.payment_webhook_events ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.payment_webhook_events FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.payment_webhook_events TO authenticated;
GRANT ALL ON TABLE public.payment_webhook_events TO service_role;

DROP POLICY IF EXISTS "payment_webhook_events_admin_select" ON public.payment_webhook_events;
CREATE POLICY "payment_webhook_events_admin_select"
  ON public.payment_webhook_events
  FOR SELECT TO authenticated
  USING (
    public.has_platform_permission('platform.finance.view')
    OR public.is_platform_admin()
  );
