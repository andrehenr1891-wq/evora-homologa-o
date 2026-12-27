-- ============================================================================
-- EVORA — Migration V: Vitrine Pública, Banners de Destaque & Cupom Público
-- ============================================================================

ALTER TABLE public.events
  ADD COLUMN IF NOT EXISTS banner_url text,
  ADD COLUMN IF NOT EXISTS featured boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS featured_order integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS featured_tagline text;

CREATE INDEX IF NOT EXISTS idx_events_public_featured
  ON public.events (featured DESC, featured_order ASC, starts_at ASC)
  WHERE status = 'published' AND visibility = 'public';

-- Garantir leitura pública das categorias ativas para filtros da vitrine/ticketeria
DROP POLICY IF EXISTS "event_categories_public_read" ON public.event_categories;
CREATE POLICY "event_categories_public_read"
  ON public.event_categories
  FOR SELECT TO anon, authenticated
  USING (active = true);

-- Validação segura de cupom na vitrine pública sem expor a tabela coupons
CREATE OR REPLACE FUNCTION public.validate_public_coupon(
  p_event_id uuid,
  p_code text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_coupon public.coupons%ROWTYPE;
BEGIN
  IF p_code IS NULL OR btrim(p_code) = '' THEN
    RETURN jsonb_build_object('valid', false, 'reason', 'Informe um código de cupom.');
  END IF;

  SELECT c.* INTO v_coupon
  FROM public.coupons c
  JOIN public.events e ON e.id = c.event_id
  WHERE c.event_id = p_event_id
    AND e.status = 'published'
    AND e.visibility = 'public'
    AND upper(c.code) = upper(btrim(p_code))
    AND c.active = true
    AND (c.expires_at IS NULL OR c.expires_at > now())
    AND (c.max_uses IS NULL OR c.used_count < c.max_uses)
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('valid', false, 'reason', 'Cupom inválido, esgotado ou expirado.');
  END IF;

  RETURN jsonb_build_object(
    'valid', true,
    'code', v_coupon.code,
    'discount_type', v_coupon.discount_type,
    'discount_value', v_coupon.discount_value
  );
END;
$$;

REVOKE ALL ON FUNCTION public.validate_public_coupon(uuid, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.validate_public_coupon(uuid, text) TO anon, authenticated;
