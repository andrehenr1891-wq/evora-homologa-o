-- ============================================================================
-- EVORA — Migration Q: Fase 10 (Assinaturas, Cobranças e Limites por Plano)
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.billing_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  subscription_id uuid NOT NULL REFERENCES public.subscriptions(id) ON DELETE CASCADE,
  plan_id uuid NOT NULL REFERENCES public.plans(id) ON DELETE RESTRICT,
  amount_cents bigint NOT NULL CHECK (amount_cents >= 0),
  status text NOT NULL DEFAULT 'pending' CHECK (
    status IN ('pending', 'paid', 'overdue', 'cancelled', 'refunded')
  ),
  due_date date NOT NULL DEFAULT CURRENT_DATE,
  paid_at timestamptz,
  provider text NOT NULL DEFAULT 'manual' CHECK (
    provider IN ('manual', 'asaas', 'mercadopago', 'stripe')
  ),
  external_invoice_id text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS billing_records_org_idx
  ON public.billing_records (organization_id, status, due_date DESC);

ALTER TABLE public.billing_records ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.billing_records FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON TABLE public.billing_records TO authenticated;
GRANT ALL ON TABLE public.billing_records TO service_role;

DROP TRIGGER IF EXISTS trg_billing_records_updated_at ON public.billing_records;
CREATE TRIGGER trg_billing_records_updated_at
  BEFORE UPDATE ON public.billing_records
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

DROP POLICY IF EXISTS "billing_records_select" ON public.billing_records;
CREATE POLICY "billing_records_select"
  ON public.billing_records
  FOR SELECT TO authenticated
  USING (
    public.has_org_permission(organization_id, 'organization.view')
    OR public.has_org_permission(organization_id, 'finance.view')
    OR public.has_platform_permission('platform.finance.view')
    OR public.has_platform_permission('platform.commercial.manage')
  );

DROP POLICY IF EXISTS "billing_records_manage_admin" ON public.billing_records;
CREATE POLICY "billing_records_manage_admin"
  ON public.billing_records
  FOR ALL TO authenticated
  USING (
    public.has_platform_permission('platform.commercial.manage')
    OR public.has_platform_permission('platform.finance.view')
  )
  WITH CHECK (
    public.has_platform_permission('platform.commercial.manage')
    OR public.has_platform_permission('platform.finance.view')
  );

CREATE OR REPLACE FUNCTION public.check_organization_plan_limit(
  p_org_id uuid,
  p_resource text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_plan_code text := 'free';
  v_limits jsonb := '{"max_events": 2, "max_members": 3}'::jsonb;
  v_limit_val integer;
  v_current integer := 0;
BEGIN
  IF auth.uid() IS NULL OR NOT public.has_org_permission(p_org_id, 'organization.view') THEN
    RAISE EXCEPTION 'Sem permissão para consultar limites da organização.';
  END IF;

  SELECT p.code, p.limits INTO v_plan_code, v_limits
  FROM public.subscriptions s
  JOIN public.plans p ON p.id = s.plan_id
  WHERE s.organization_id = p_org_id
    AND s.status IN ('active', 'trialing')
  ORDER BY s.created_at DESC
  LIMIT 1;

  IF NOT FOUND THEN
    v_plan_code := 'free';
    v_limits := '{"max_events": 2, "max_members": 3}'::jsonb;
  END IF;

  IF p_resource = 'events' THEN
    v_limit_val := COALESCE((v_limits->>'max_events')::integer, 2);
    SELECT count(*)::integer INTO v_current FROM public.events WHERE organization_id = p_org_id;
  ELSIF p_resource = 'members' THEN
    v_limit_val := COALESCE((v_limits->>'max_members')::integer, 3);
    SELECT count(*)::integer INTO v_current FROM public.organization_members WHERE organization_id = p_org_id AND active = true;
  ELSE
    RAISE EXCEPTION 'Recurso desconhecido: %', p_resource;
  END IF;

  RETURN jsonb_build_object(
    'plan_code', v_plan_code,
    'resource', p_resource,
    'current_count', v_current,
    'limit_value', v_limit_val,
    'allowed', (v_limit_val < 0 OR v_current < v_limit_val)
  );
END;
$$;

REVOKE ALL ON FUNCTION public.check_organization_plan_limit(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.check_organization_plan_limit(uuid, text) TO authenticated;
