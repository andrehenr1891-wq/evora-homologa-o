-- ============================================================================
-- EVORA — Migration X: Fase D (Máquina de Estados de Pagamento & Conciliação)
-- ============================================================================

ALTER TABLE public.ticket_orders
  ADD COLUMN IF NOT EXISTS reserved_until timestamptz,
  ADD COLUMN IF NOT EXISTS cancelled_at timestamptz,
  ADD COLUMN IF NOT EXISTS refunded_at timestamptz;

ALTER TABLE public.payment_transactions
  ADD COLUMN IF NOT EXISTS external_charge_id text,
  ADD COLUMN IF NOT EXISTS fee_cents bigint NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS net_amount_cents bigint NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS refunded_cents bigint NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS failure_reason text,
  ADD COLUMN IF NOT EXISTS paid_at timestamptz,
  ADD COLUMN IF NOT EXISTS refunded_at timestamptz;

CREATE INDEX IF NOT EXISTS idx_payment_tx_provider_charge
  ON public.payment_transactions (provider, external_charge_id)
  WHERE external_charge_id IS NOT NULL;

CREATE OR REPLACE FUNCTION public.process_payment_webhook_event(
  p_provider text,
  p_external_event_id text,
  p_action text,
  p_external_charge_id text DEFAULT NULL,
  p_order_id uuid DEFAULT NULL,
  p_fee_cents bigint DEFAULT 0
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_tx public.payment_transactions%ROWTYPE;
  v_order public.ticket_orders%ROWTYPE;
  v_safe_fee bigint := GREATEST(0, COALESCE(p_fee_cents, 0));
BEGIN
  IF p_external_charge_id IS NOT NULL AND btrim(p_external_charge_id) <> '' THEN
    SELECT * INTO v_tx
    FROM public.payment_transactions
    WHERE provider = p_provider
      AND external_charge_id = p_external_charge_id
    FOR UPDATE;
  END IF;

  IF NOT FOUND AND p_order_id IS NOT NULL THEN
    SELECT * INTO v_tx
    FROM public.payment_transactions
    WHERE order_id = p_order_id
    ORDER BY created_at DESC
    LIMIT 1
    FOR UPDATE;
  END IF;

  IF NOT FOUND THEN
    UPDATE public.payment_webhook_events
    SET processing_status = 'ignored',
        processed_at = now(),
        error_message = 'Transação não localizada para conciliação.'
    WHERE provider = p_provider AND external_event_id = p_external_event_id;

    RETURN jsonb_build_object('matched', false, 'status', 'ignored');
  END IF;

  SELECT * INTO v_order
  FROM public.ticket_orders
  WHERE id = v_tx.order_id
  FOR UPDATE;

  IF p_action = 'confirm' THEN
    IF v_tx.status IN ('pending', 'processing') THEN
      UPDATE public.payment_transactions
      SET status = 'paid',
          fee_cents = v_safe_fee,
          net_amount_cents = GREATEST(0, amount_cents - v_safe_fee),
          paid_at = now()
      WHERE id = v_tx.id;

      UPDATE public.ticket_orders
      SET status = 'paid'
      WHERE id = v_tx.order_id AND status = 'pending_payment';
    END IF;
  ELSIF p_action IN ('refund', 'chargeback') THEN
    IF v_tx.status IN ('paid', 'pending', 'processing') THEN
      UPDATE public.payment_transactions
      SET status = CASE WHEN p_action = 'chargeback' THEN 'chargeback' ELSE 'refunded' END,
          refunded_cents = amount_cents,
          refunded_at = now()
      WHERE id = v_tx.id;

      UPDATE public.ticket_orders
      SET status = 'refunded',
          refunded_at = now()
      WHERE id = v_tx.order_id;

      UPDATE public.tickets
      SET status = 'refunded'
      WHERE order_id = v_tx.order_id AND status = 'valid';
    END IF;
  ELSIF p_action = 'fail' THEN
    IF v_tx.status IN ('pending', 'processing') THEN
      UPDATE public.payment_transactions
      SET status = 'failed',
          failure_reason = 'Pagamento recusado ou expirado via webhook.'
      WHERE id = v_tx.id;

      UPDATE public.ticket_orders
      SET status = 'cancelled',
          cancelled_at = now()
      WHERE id = v_tx.order_id AND status = 'pending_payment';
    END IF;
  END IF;

  UPDATE public.payment_webhook_events
  SET processing_status = 'processed',
      processed_at = now()
  WHERE provider = p_provider AND external_event_id = p_external_event_id;

  RETURN jsonb_build_object(
    'matched', true,
    'order_id', v_tx.order_id,
    'action', p_action,
    'status', 'processed'
  );
END;
$$;

REVOKE ALL ON FUNCTION public.process_payment_webhook_event(text, text, text, text, uuid, bigint) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.process_payment_webhook_event(text, text, text, text, uuid, bigint) TO service_role;
