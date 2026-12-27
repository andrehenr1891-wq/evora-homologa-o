-- ============================================================================
-- EVORA — Migration K: Planos Dinâmicos, Assinantes e Cadastro Completo
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Catálogo dinâmico de planos (plans)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE CHECK (code ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  name text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 2 AND 80),
  tagline text NOT NULL DEFAULT '',
  description text,
  price_cents bigint CHECK (price_cents IS NULL OR price_cents >= 0),
  billing_interval text NOT NULL DEFAULT 'monthly' CHECK (
    billing_interval IN ('monthly', 'yearly', 'custom')
  ),
  is_custom_price boolean NOT NULL DEFAULT false,
  highlighted boolean NOT NULL DEFAULT false,
  sort_order integer NOT NULL DEFAULT 0,
  active boolean NOT NULL DEFAULT true,
  features jsonb NOT NULL DEFAULT '[]'::jsonb,
  limits jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.plans ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.plans FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.plans TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON TABLE public.plans TO authenticated;
GRANT ALL ON TABLE public.plans TO service_role;

DROP TRIGGER IF EXISTS trg_plans_updated_at ON public.plans;
CREATE TRIGGER trg_plans_updated_at
  BEFORE UPDATE ON public.plans
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

DROP POLICY IF EXISTS "plans_select_public_or_admin" ON public.plans;
CREATE POLICY "plans_select_public_or_admin"
  ON public.plans
  FOR SELECT TO anon, authenticated
  USING (active = true OR public.is_platform_admin());

DROP POLICY IF EXISTS "plans_manage_admin" ON public.plans;
CREATE POLICY "plans_manage_admin"
  ON public.plans
  FOR ALL TO authenticated
  USING (
    public.has_platform_permission('platform.commercial.manage')
    OR public.has_platform_permission('platform.settings.manage')
  )
  WITH CHECK (
    public.has_platform_permission('platform.commercial.manage')
    OR public.has_platform_permission('platform.settings.manage')
  );

INSERT INTO public.plans (code, name, tagline, description, price_cents, billing_interval, is_custom_price, highlighted, sort_order, active, features, limits)
VALUES
  (
    'free',
    'FREE',
    'Entrada e experimentação',
    'Para conhecer o ecossistema EVORA com 1 organização e eventos iniciais.',
    0,
    'monthly',
    false,
    false,
    10,
    true,
    '["Gestão básica de eventos", "Inscrições gratuitas com QR Code", "Solicitações no EVORA Market"]'::jsonb,
    '{"max_events": 2, "max_members": 3}'::jsonb
  ),
  (
    'pro',
    'PRO',
    'Organizadores em crescimento',
    'Operação recorrente com orçamentos, financeiro e fornecedores.',
    9900,
    'monthly',
    false,
    false,
    20,
    true,
    '["Eventos e tarefas operacionais", "Orçamentos e fluxo de caixa", "Gestão de fornecedores e patrocinadores"]'::jsonb,
    '{"max_events": 15, "max_members": 10}'::jsonb
  ),
  (
    'business',
    'BUSINESS',
    'Produtoras e equipes',
    'Equipes multidisciplinares, múltiplos eventos, lotes e credenciamento completo.',
    24900,
    'monthly',
    false,
    true,
    30,
    true,
    '["Múltiplos eventos simultâneos", "Check-in com QR Code e controle de acesso", "Exportação financeira e relatórios"]'::jsonb,
    '{"max_events": 100, "max_members": 50}'::jsonb
  ),
  (
    'enterprise',
    'ENTERPRISE (COMPLETO)',
    'Operações avançadas e ecossistema completo',
    'Acesso integral a todos os módulos EVORA: Platform, Tickets, Market, Financeiro e Parceiros.',
    NULL,
    'custom',
    true,
    false,
    40,
    true,
    '["Todos os módulos do ecossistema EVORA", "Eventos e membros ilimitados", "Governança dedicada, auditoria e suporte prioritário"]'::jsonb,
    '{"max_events": -1, "max_members": -1}'::jsonb
  )
ON CONFLICT (code) DO NOTHING;

-- ----------------------------------------------------------------------------
-- 2. Assinantes (subscriptions)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  plan_id uuid NOT NULL REFERENCES public.plans(id) ON DELETE RESTRICT,
  subscriber_user_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  status text NOT NULL DEFAULT 'active' CHECK (
    status IN ('active', 'trialing', 'past_due', 'cancelled')
  ),
  starts_at timestamptz NOT NULL DEFAULT now(),
  ends_at timestamptz,
  notes text,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS subscriptions_org_status_idx
  ON public.subscriptions (organization_id, status);

ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.subscriptions FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.subscriptions TO authenticated;
GRANT ALL ON TABLE public.subscriptions TO service_role;

DROP TRIGGER IF EXISTS trg_subscriptions_updated_at ON public.subscriptions;
CREATE TRIGGER trg_subscriptions_updated_at
  BEFORE UPDATE ON public.subscriptions
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

DROP POLICY IF EXISTS "subscriptions_select" ON public.subscriptions;
CREATE POLICY "subscriptions_select"
  ON public.subscriptions
  FOR SELECT TO authenticated
  USING (
    public.is_platform_admin()
    OR public.has_org_permission(organization_id, 'organization.view')
  );

DROP POLICY IF EXISTS "subscriptions_manage_admin" ON public.subscriptions;
CREATE POLICY "subscriptions_manage_admin"
  ON public.subscriptions
  FOR ALL TO authenticated
  USING (
    public.has_platform_permission('platform.commercial.manage')
    OR public.has_platform_permission('platform.settings.manage')
  )
  WITH CHECK (
    public.has_platform_permission('platform.commercial.manage')
    OR public.has_platform_permission('platform.settings.manage')
  );

-- ----------------------------------------------------------------------------
-- 3. Completude de perfil e registro de concordância no cadastro (profiles)
-- ----------------------------------------------------------------------------
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS company_name text,
  ADD COLUMN IF NOT EXISTS document_number text,
  ADD COLUMN IF NOT EXISTS terms_version text,
  ADD COLUMN IF NOT EXISTS terms_accepted_at timestamptz,
  ADD COLUMN IF NOT EXISTS privacy_version text,
  ADD COLUMN IF NOT EXISTS privacy_accepted_at timestamptz,
  ADD COLUMN IF NOT EXISTS cookies_accepted_at timestamptz,
  ADD COLUMN IF NOT EXISTS cancellation_accepted_at timestamptz;

CREATE OR REPLACE FUNCTION public.create_signup_profile()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_meta jsonb := COALESCE(NEW.raw_user_meta_data, '{}'::jsonb);
  v_display text := COALESCE(
    NULLIF(btrim(v_meta->>'display_name'), ''),
    NULLIF(btrim(v_meta->>'full_name'), ''),
    split_part(COALESCE(NEW.email, ''), '@', 1),
    'Usuário EVORA'
  );
BEGIN
  INSERT INTO public.profiles (
    id,
    display_name,
    phone,
    company_name,
    document_number,
    terms_version,
    terms_accepted_at,
    privacy_version,
    privacy_accepted_at,
    cookies_accepted_at,
    cancellation_accepted_at
  )
  VALUES (
    NEW.id,
    v_display,
    NULLIF(btrim(v_meta->>'phone'), ''),
    NULLIF(btrim(v_meta->>'company_name'), ''),
    NULLIF(btrim(v_meta->>'document_number'), ''),
    NULLIF(btrim(v_meta->>'terms_version'), ''),
    CASE WHEN NULLIF(v_meta->>'terms_accepted_at', '') IS NOT NULL THEN (v_meta->>'terms_accepted_at')::timestamptz ELSE NULL END,
    NULLIF(btrim(v_meta->>'privacy_version'), ''),
    CASE WHEN NULLIF(v_meta->>'privacy_accepted_at', '') IS NOT NULL THEN (v_meta->>'privacy_accepted_at')::timestamptz ELSE NULL END,
    CASE WHEN NULLIF(v_meta->>'cookies_accepted_at', '') IS NOT NULL THEN (v_meta->>'cookies_accepted_at')::timestamptz ELSE NULL END,
    CASE WHEN NULLIF(v_meta->>'cancellation_accepted_at', '') IS NOT NULL THEN (v_meta->>'cancellation_accepted_at')::timestamptz ELSE NULL END
  )
  ON CONFLICT (id) DO UPDATE SET
    display_name = COALESCE(NULLIF(EXCLUDED.display_name, ''), public.profiles.display_name),
    phone = COALESCE(EXCLUDED.phone, public.profiles.phone),
    company_name = COALESCE(EXCLUDED.company_name, public.profiles.company_name),
    document_number = COALESCE(EXCLUDED.document_number, public.profiles.document_number),
    terms_version = COALESCE(EXCLUDED.terms_version, public.profiles.terms_version),
    terms_accepted_at = COALESCE(EXCLUDED.terms_accepted_at, public.profiles.terms_accepted_at),
    privacy_version = COALESCE(EXCLUDED.privacy_version, public.profiles.privacy_version),
    privacy_accepted_at = COALESCE(EXCLUDED.privacy_accepted_at, public.profiles.privacy_accepted_at),
    cookies_accepted_at = COALESCE(EXCLUDED.cookies_accepted_at, public.profiles.cookies_accepted_at),
    cancellation_accepted_at = COALESCE(EXCLUDED.cancellation_accepted_at, public.profiles.cancellation_accepted_at);

  RETURN NEW;
END;
$$;
