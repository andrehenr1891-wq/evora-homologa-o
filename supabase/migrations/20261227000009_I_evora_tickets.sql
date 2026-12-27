-- ============================================================================
-- EVORA — Migration I: Fase 5 (EVORA Tickets & Credenciamento)
-- ============================================================================
-- Escopo:
--   1. Tipos e lotes de ingressos (ticket_types)
--   2. Cupons de desconto (coupons)
--   3. Pedidos de ingresso (ticket_orders) e transações de pagamento (payment_transactions)
--   4. Ingressos emitidos com token SHA-256 sem PII no QR (tickets)
--   5. Registros de check-in com bloqueio atômico de duplicidade (checkins)
--   6. RPCs transacionais: create_ticket_order_and_issue_free e perform_ticket_checkin
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Tipos de ingressos (ticket_types)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.ticket_types (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 2 AND 120),
  description text,
  price_cents bigint NOT NULL DEFAULT 0 CHECK (price_cents >= 0),
  currency text NOT NULL DEFAULT 'BRL' CHECK (char_length(currency) = 3),
  quantity_total integer NOT NULL CHECK (quantity_total > 0),
  quantity_sold integer NOT NULL DEFAULT 0 CHECK (quantity_sold >= 0 AND quantity_sold <= quantity_total),
  max_per_order integer NOT NULL DEFAULT 5 CHECK (max_per_order BETWEEN 1 AND 50),
  show_remaining_stock boolean NOT NULL DEFAULT false,
  sales_starts_at timestamptz,
  sales_ends_at timestamptz,
  active boolean NOT NULL DEFAULT true,
  created_by uuid NOT NULL REFERENCES public.profiles(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS ticket_types_event_idx
  ON public.ticket_types (event_id, active);

ALTER TABLE public.ticket_types ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.ticket_types FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.ticket_types TO authenticated;
GRANT ALL ON TABLE public.ticket_types TO service_role;

DROP TRIGGER IF EXISTS trg_ticket_types_updated_at ON public.ticket_types;
CREATE TRIGGER trg_ticket_types_updated_at
  BEFORE UPDATE ON public.ticket_types
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

DROP POLICY IF EXISTS "ticket_types_select_org" ON public.ticket_types;
CREATE POLICY "ticket_types_select_org" ON public.ticket_types
  FOR SELECT TO authenticated
  USING (public.has_org_permission(organization_id, 'tickets.view'));

DROP POLICY IF EXISTS "ticket_types_insert_org" ON public.ticket_types;
CREATE POLICY "ticket_types_insert_org" ON public.ticket_types
  FOR INSERT TO authenticated
  WITH CHECK (
    created_by = auth.uid()
    AND public.has_org_permission(organization_id, 'tickets.create')
    AND EXISTS (
      SELECT 1 FROM public.events e
      WHERE e.id = event_id AND e.organization_id = ticket_types.organization_id
    )
  );

DROP POLICY IF EXISTS "ticket_types_update_org" ON public.ticket_types;
CREATE POLICY "ticket_types_update_org" ON public.ticket_types
  FOR UPDATE TO authenticated
  USING (public.has_org_permission(organization_id, 'tickets.manage'))
  WITH CHECK (public.has_org_permission(organization_id, 'tickets.manage'));

DROP POLICY IF EXISTS "ticket_types_delete_org" ON public.ticket_types;
CREATE POLICY "ticket_types_delete_org" ON public.ticket_types
  FOR DELETE TO authenticated
  USING (public.has_org_permission(organization_id, 'tickets.manage'));

-- ----------------------------------------------------------------------------
-- 2. Cupons (coupons)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.coupons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  code text NOT NULL CHECK (char_length(btrim(code)) BETWEEN 2 AND 40),
  discount_type text NOT NULL CHECK (discount_type IN ('percent_bps', 'fixed_cents')),
  discount_value integer NOT NULL CHECK (discount_value > 0),
  max_uses integer CHECK (max_uses IS NULL OR max_uses > 0),
  used_count integer NOT NULL DEFAULT 0 CHECK (used_count >= 0),
  expires_at timestamptz,
  active boolean NOT NULL DEFAULT true,
  created_by uuid NOT NULL REFERENCES public.profiles(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT coupons_event_code_unique UNIQUE (event_id, code)
);

ALTER TABLE public.coupons ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.coupons FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.coupons TO authenticated;
GRANT ALL ON TABLE public.coupons TO service_role;

DROP TRIGGER IF EXISTS trg_coupons_updated_at ON public.coupons;
CREATE TRIGGER trg_coupons_updated_at
  BEFORE UPDATE ON public.coupons
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

DROP POLICY IF EXISTS "coupons_select_org" ON public.coupons;
CREATE POLICY "coupons_select_org" ON public.coupons
  FOR SELECT TO authenticated
  USING (public.has_org_permission(organization_id, 'tickets.view'));

DROP POLICY IF EXISTS "coupons_manage_org" ON public.coupons;
CREATE POLICY "coupons_manage_org" ON public.coupons
  FOR ALL TO authenticated
  USING (public.has_org_permission(organization_id, 'tickets.manage'))
  WITH CHECK (
    public.has_org_permission(organization_id, 'tickets.manage')
    AND EXISTS (
      SELECT 1 FROM public.events e
      WHERE e.id = event_id AND e.organization_id = coupons.organization_id
    )
  );

-- ----------------------------------------------------------------------------
-- 3. Pedidos (ticket_orders)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.ticket_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  buyer_user_id uuid NOT NULL REFERENCES public.profiles(id),
  buyer_name text NOT NULL CHECK (char_length(btrim(buyer_name)) BETWEEN 2 AND 160),
  buyer_email text NOT NULL CHECK (char_length(btrim(buyer_email)) BETWEEN 3 AND 254),
  coupon_id uuid REFERENCES public.coupons(id) ON DELETE SET NULL,
  subtotal_cents bigint NOT NULL DEFAULT 0 CHECK (subtotal_cents >= 0),
  discount_cents bigint NOT NULL DEFAULT 0 CHECK (discount_cents >= 0),
  platform_fee_cents bigint NOT NULL DEFAULT 0 CHECK (platform_fee_cents >= 0),
  total_cents bigint NOT NULL DEFAULT 0 CHECK (total_cents >= 0),
  status text NOT NULL DEFAULT 'pending_payment' CHECK (
    status IN ('pending_payment', 'paid', 'cancelled', 'refunded')
  ),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS ticket_orders_event_idx
  ON public.ticket_orders (event_id, status, created_at DESC);

ALTER TABLE public.ticket_orders ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.ticket_orders FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.ticket_orders TO authenticated;
GRANT ALL ON TABLE public.ticket_orders TO service_role;

DROP TRIGGER IF EXISTS trg_ticket_orders_updated_at ON public.ticket_orders;
CREATE TRIGGER trg_ticket_orders_updated_at
  BEFORE UPDATE ON public.ticket_orders
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

DROP POLICY IF EXISTS "ticket_orders_select" ON public.ticket_orders;
CREATE POLICY "ticket_orders_select" ON public.ticket_orders
  FOR SELECT TO authenticated
  USING (
    buyer_user_id = auth.uid()
    OR public.has_org_permission(organization_id, 'tickets.sales.view')
  );

-- ----------------------------------------------------------------------------
-- 4. Ingressos individuais (tickets)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.tickets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  order_id uuid NOT NULL REFERENCES public.ticket_orders(id) ON DELETE CASCADE,
  ticket_type_id uuid NOT NULL REFERENCES public.ticket_types(id) ON DELETE RESTRICT,
  participant_name text NOT NULL CHECK (char_length(btrim(participant_name)) BETWEEN 2 AND 160),
  participant_email text,
  qr_token_hash bytea NOT NULL UNIQUE,
  status text NOT NULL DEFAULT 'issued' CHECK (
    status IN ('issued', 'checked_in', 'cancelled', 'refunded')
  ),
  checked_in_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS tickets_event_status_idx
  ON public.tickets (event_id, status);

ALTER TABLE public.tickets ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.tickets FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.tickets TO authenticated;
GRANT ALL ON TABLE public.tickets TO service_role;

DROP POLICY IF EXISTS "tickets_select" ON public.tickets;
CREATE POLICY "tickets_select" ON public.tickets
  FOR SELECT TO authenticated
  USING (
    public.has_org_permission(organization_id, 'tickets.view')
    OR EXISTS (
      SELECT 1 FROM public.ticket_orders o
      WHERE o.id = tickets.order_id AND o.buyer_user_id = auth.uid()
    )
  );

-- ----------------------------------------------------------------------------
-- 5. Check-ins (checkins)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.checkins (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  ticket_id uuid REFERENCES public.tickets(id) ON DELETE SET NULL,
  operator_id uuid NOT NULL REFERENCES public.profiles(id),
  device_label text NOT NULL DEFAULT 'web',
  result text NOT NULL CHECK (result IN ('accepted', 'duplicate', 'invalid', 'cancelled')),
  checked_in_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS checkins_event_time_idx
  ON public.checkins (event_id, checked_in_at DESC);

ALTER TABLE public.checkins ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.checkins FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.checkins TO authenticated;
GRANT ALL ON TABLE public.checkins TO service_role;

DROP POLICY IF EXISTS "checkins_select_org" ON public.checkins;
CREATE POLICY "checkins_select_org" ON public.checkins
  FOR SELECT TO authenticated
  USING (public.has_org_permission(organization_id, 'tickets.checkin.manage'));

-- ----------------------------------------------------------------------------
-- 6. Transações de pagamento (payment_transactions)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.payment_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  order_id uuid NOT NULL REFERENCES public.ticket_orders(id) ON DELETE CASCADE,
  provider text NOT NULL CHECK (provider IN ('free', 'asaas', 'mercadopago', 'stripe')),
  idempotency_key text NOT NULL UNIQUE,
  external_id text,
  amount_cents bigint NOT NULL CHECK (amount_cents >= 0),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'failed', 'refunded')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.payment_transactions ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.payment_transactions FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.payment_transactions TO authenticated;
GRANT ALL ON TABLE public.payment_transactions TO service_role;

DROP TRIGGER IF EXISTS trg_payment_transactions_updated_at ON public.payment_transactions;
CREATE TRIGGER trg_payment_transactions_updated_at
  BEFORE UPDATE ON public.payment_transactions
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

DROP POLICY IF EXISTS "payment_transactions_select" ON public.payment_transactions;
CREATE POLICY "payment_transactions_select" ON public.payment_transactions
  FOR SELECT TO authenticated
  USING (
    public.has_org_permission(organization_id, 'tickets.sales.view')
    OR EXISTS (
      SELECT 1 FROM public.ticket_orders o
      WHERE o.id = payment_transactions.order_id AND o.buyer_user_id = auth.uid()
    )
  );

-- ----------------------------------------------------------------------------
-- 7. RPC transacional: criação de pedido e emissão imediata apenas se gratuito
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.create_ticket_order_and_issue(
  p_event_id uuid,
  p_ticket_type_id uuid,
  p_quantity integer,
  p_buyer_name text,
  p_buyer_email text,
  p_participant_names text[],
  p_coupon_code text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_tt public.ticket_types%ROWTYPE;
  v_coupon public.coupons%ROWTYPE;
  v_coupon_id uuid := NULL;
  v_subtotal bigint;
  v_discount bigint := 0;
  v_total bigint;
  v_order_id uuid;
  v_tokens text[] := ARRAY[]::text[];
  v_token text;
  i integer;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Autenticação obrigatória.';
  END IF;

  IF p_quantity IS NULL OR p_quantity < 1 THEN
    RAISE EXCEPTION 'Quantidade inválida.';
  END IF;

  IF array_length(p_participant_names, 1) IS DISTINCT FROM p_quantity THEN
    RAISE EXCEPTION 'Informe o nome de cada participante.';
  END IF;

  SELECT * INTO v_tt
  FROM public.ticket_types
  WHERE id = p_ticket_type_id AND event_id = p_event_id AND active = true
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Tipo de ingresso indisponível.';
  END IF;

  IF p_quantity > v_tt.max_per_order THEN
    RAISE EXCEPTION 'Quantidade excede o limite por pedido.';
  END IF;

  IF v_tt.quantity_sold + p_quantity > v_tt.quantity_total THEN
    RAISE EXCEPTION 'Estoque insuficiente para este lote.';
  END IF;

  v_subtotal := v_tt.price_cents * p_quantity;

  IF p_coupon_code IS NOT NULL AND btrim(p_coupon_code) <> '' THEN
    SELECT * INTO v_coupon
    FROM public.coupons
    WHERE event_id = p_event_id
      AND upper(code) = upper(btrim(p_coupon_code))
      AND active = true
      AND (expires_at IS NULL OR expires_at > now())
    FOR UPDATE;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Cupom inválido ou expirado.';
    END IF;

    IF v_coupon.max_uses IS NOT NULL AND v_coupon.used_count >= v_coupon.max_uses THEN
      RAISE EXCEPTION 'Cupom esgotado.';
    END IF;

    v_coupon_id := v_coupon.id;
    IF v_coupon.discount_type = 'percent_bps' THEN
      v_discount := (v_subtotal * v_coupon.discount_value) / 10000;
    ELSE
      v_discount := LEAST(v_subtotal, v_coupon.discount_value);
    END IF;

    UPDATE public.coupons SET used_count = used_count + 1 WHERE id = v_coupon.id;
  END IF;

  v_total := GREATEST(0, v_subtotal - v_discount);

  INSERT INTO public.ticket_orders (
    organization_id, event_id, buyer_user_id, buyer_name, buyer_email,
    coupon_id, subtotal_cents, discount_cents, platform_fee_cents, total_cents, status
  )
  VALUES (
    v_tt.organization_id, p_event_id, v_uid, btrim(p_buyer_name), lower(btrim(p_buyer_email)),
    v_coupon_id, v_subtotal, v_discount, 0, v_total,
    CASE WHEN v_total = 0 THEN 'paid' ELSE 'pending_payment' END
  )
  RETURNING id INTO v_order_id;

  IF v_total = 0 THEN
    UPDATE public.ticket_types
    SET quantity_sold = quantity_sold + p_quantity
    WHERE id = v_tt.id;

    INSERT INTO public.payment_transactions (
      organization_id, order_id, provider, idempotency_key, amount_cents, status
    )
    VALUES (
      v_tt.organization_id, v_order_id, 'free', 'free-' || v_order_id::text, 0, 'confirmed'
    );

    FOR i IN 1..p_quantity LOOP
      v_token := encode(extensions.gen_random_bytes(24), 'hex');
      INSERT INTO public.tickets (
        organization_id, event_id, order_id, ticket_type_id,
        participant_name, participant_email, qr_token_hash, status
      )
      VALUES (
        v_tt.organization_id, p_event_id, v_order_id, v_tt.id,
        btrim(p_participant_names[i]), lower(btrim(p_buyer_email)),
        extensions.digest(convert_to(v_token, 'UTF8'), 'sha256'),
        'issued'
      );
      v_tokens := array_append(v_tokens, v_token);
    END LOOP;
  ELSE
    INSERT INTO public.payment_transactions (
      organization_id, order_id, provider, idempotency_key, amount_cents, status
    )
    VALUES (
      v_tt.organization_id, v_order_id, 'asaas', 'pending-' || v_order_id::text, v_total, 'pending'
    );
  END IF;

  RETURN jsonb_build_object(
    'order_id', v_order_id,
    'status', CASE WHEN v_total = 0 THEN 'paid' ELSE 'pending_payment' END,
    'total_cents', v_total,
    'issued_tokens', to_jsonb(v_tokens)
  );
END;
$$;

REVOKE ALL ON FUNCTION public.create_ticket_order_and_issue(uuid, uuid, integer, text, text, text[], text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_ticket_order_and_issue(uuid, uuid, integer, text, text, text[], text) TO authenticated;

-- ----------------------------------------------------------------------------
-- 8. RPC transacional: check-in atômico via QR token
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.perform_ticket_checkin(
  p_organization_id uuid,
  p_event_id uuid,
  p_qr_token text,
  p_device_label text DEFAULT 'web'
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_hash bytea;
  v_ticket public.tickets%ROWTYPE;
BEGIN
  IF v_uid IS NULL OR NOT public.has_org_permission(p_organization_id, 'tickets.checkin.manage') THEN
    RAISE EXCEPTION 'Sem permissão para realizar check-in.';
  END IF;

  v_hash := extensions.digest(convert_to(btrim(p_qr_token), 'UTF8'), 'sha256');

  SELECT * INTO v_ticket
  FROM public.tickets
  WHERE organization_id = p_organization_id
    AND event_id = p_event_id
    AND qr_token_hash = v_hash
  FOR UPDATE;

  IF NOT FOUND THEN
    INSERT INTO public.checkins (organization_id, event_id, ticket_id, operator_id, device_label, result)
    VALUES (p_organization_id, p_event_id, NULL, v_uid, COALESCE(NULLIF(btrim(p_device_label), ''), 'web'), 'invalid');
    RETURN jsonb_build_object('result', 'invalid', 'ticket_id', NULL, 'participant_name', NULL);
  END IF;

  IF v_ticket.status IN ('cancelled', 'refunded') THEN
    INSERT INTO public.checkins (organization_id, event_id, ticket_id, operator_id, device_label, result)
    VALUES (p_organization_id, p_event_id, v_ticket.id, v_uid, COALESCE(NULLIF(btrim(p_device_label), ''), 'web'), 'cancelled');
    RETURN jsonb_build_object('result', 'cancelled', 'ticket_id', v_ticket.id, 'participant_name', v_ticket.participant_name);
  END IF;

  IF v_ticket.status = 'checked_in' THEN
    INSERT INTO public.checkins (organization_id, event_id, ticket_id, operator_id, device_label, result)
    VALUES (p_organization_id, p_event_id, v_ticket.id, v_uid, COALESCE(NULLIF(btrim(p_device_label), ''), 'web'), 'duplicate');
    RETURN jsonb_build_object('result', 'duplicate', 'ticket_id', v_ticket.id, 'participant_name', v_ticket.participant_name);
  END IF;

  UPDATE public.tickets
  SET status = 'checked_in', checked_in_at = now()
  WHERE id = v_ticket.id;

  INSERT INTO public.checkins (organization_id, event_id, ticket_id, operator_id, device_label, result)
  VALUES (p_organization_id, p_event_id, v_ticket.id, v_uid, COALESCE(NULLIF(btrim(p_device_label), ''), 'web'), 'accepted');

  RETURN jsonb_build_object(
    'result', 'accepted',
    'ticket_id', v_ticket.id,
    'participant_name', v_ticket.participant_name
  );
END;
$$;

REVOKE ALL ON FUNCTION public.perform_ticket_checkin(uuid, uuid, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.perform_ticket_checkin(uuid, uuid, text, text) TO authenticated;
