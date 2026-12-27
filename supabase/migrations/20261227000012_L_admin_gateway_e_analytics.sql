-- ============================================================================
-- EVORA — Migration L: Gateway de Pagamentos, Governança Admin e Analytics
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Status ativo em organizations (suspensão/reativação pelo Super Admin)
-- ----------------------------------------------------------------------------
ALTER TABLE public.organizations
  ADD COLUMN IF NOT EXISTS active boolean NOT NULL DEFAULT true;

-- ----------------------------------------------------------------------------
-- 2. Configuração de Gateways de Pagamento (payment_gateway_configs)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.payment_gateway_configs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider text NOT NULL CHECK (provider IN ('asaas', 'mercadopago', 'stripe')),
  environment text NOT NULL DEFAULT 'sandbox' CHECK (environment IN ('sandbox', 'production')),
  active boolean NOT NULL DEFAULT false,
  default_fee_bps integer NOT NULL DEFAULT 0 CHECK (default_fee_bps BETWEEN 0 AND 3000),
  split_enabled boolean NOT NULL DEFAULT false,
  webhook_endpoint text,
  notes text,
  updated_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT payment_gateway_provider_env_unique UNIQUE (provider, environment)
);

ALTER TABLE public.payment_gateway_configs ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.payment_gateway_configs FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.payment_gateway_configs TO authenticated;
GRANT ALL ON TABLE public.payment_gateway_configs TO service_role;

DROP TRIGGER IF EXISTS trg_payment_gateway_configs_updated_at ON public.payment_gateway_configs;
CREATE TRIGGER trg_payment_gateway_configs_updated_at
  BEFORE UPDATE ON public.payment_gateway_configs
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

DROP POLICY IF EXISTS "payment_gateway_configs_admin" ON public.payment_gateway_configs;
CREATE POLICY "payment_gateway_configs_admin"
  ON public.payment_gateway_configs
  FOR ALL TO authenticated
  USING (
    public.has_platform_permission('platform.settings.manage')
    OR public.is_platform_admin()
  )
  WITH CHECK (
    public.has_platform_permission('platform.settings.manage')
  );

INSERT INTO public.payment_gateway_configs (provider, environment, active, default_fee_bps, split_enabled, notes)
VALUES
  ('asaas', 'sandbox', false, 299, true, 'Aguardando configuração de ASAAS_API_KEY no servidor'),
  ('mercadopago', 'sandbox', false, 399, true, 'Aguardando configuração de MERCADOPAGO_ACCESS_TOKEN no servidor'),
  ('stripe', 'sandbox', false, 399, true, 'Aguardando configuração de STRIPE_SECRET_KEY no servidor')
ON CONFLICT (provider, environment) DO NOTHING;

-- ----------------------------------------------------------------------------
-- 3. Leitura global controlada para Super Admin / Platform Admins (Analytics)
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "profiles_platform_admin_select" ON public.profiles;
CREATE POLICY "profiles_platform_admin_select"
  ON public.profiles
  FOR SELECT TO authenticated
  USING (public.has_platform_permission('platform.users.view'));

DROP POLICY IF EXISTS "events_platform_admin_select" ON public.events;
CREATE POLICY "events_platform_admin_select"
  ON public.events
  FOR SELECT TO authenticated
  USING (public.has_platform_permission('platform.dashboard.view'));

DROP POLICY IF EXISTS "financial_transactions_platform_admin_select" ON public.financial_transactions;
CREATE POLICY "financial_transactions_platform_admin_select"
  ON public.financial_transactions
  FOR SELECT TO authenticated
  USING (public.has_platform_permission('platform.finance.view'));

DROP POLICY IF EXISTS "ticket_orders_platform_admin_select" ON public.ticket_orders;
CREATE POLICY "ticket_orders_platform_admin_select"
  ON public.ticket_orders
  FOR SELECT TO authenticated
  USING (public.has_platform_permission('platform.finance.view'));

DROP POLICY IF EXISTS "checkins_platform_admin_select" ON public.checkins;
CREATE POLICY "checkins_platform_admin_select"
  ON public.checkins
  FOR SELECT TO authenticated
  USING (public.has_platform_permission('platform.dashboard.view'));

DROP POLICY IF EXISTS "organizations_platform_admin_update" ON public.organizations;
CREATE POLICY "organizations_platform_admin_update"
  ON public.organizations
  FOR UPDATE TO authenticated
  USING (public.has_platform_permission('platform.organizations.manage'))
  WITH CHECK (public.has_platform_permission('platform.organizations.manage'));

DROP POLICY IF EXISTS "platform_admins_manage" ON public.platform_admins;
CREATE POLICY "platform_admins_manage"
  ON public.platform_admins
  FOR ALL TO authenticated
  USING (public.has_platform_permission('platform.admins.manage'))
  WITH CHECK (public.has_platform_permission('platform.admins.manage'));
