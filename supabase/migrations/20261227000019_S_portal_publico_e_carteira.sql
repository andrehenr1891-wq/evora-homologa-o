-- ============================================================================
-- EVORA — Migration S: Fase 13 (Portal Público /e/$slug & Carteira do Participante)
-- ============================================================================

-- 1. Leitura pública controlada apenas para eventos publicados e públicos
DROP POLICY IF EXISTS "events_public_read" ON public.events;
CREATE POLICY "events_public_read"
  ON public.events
  FOR SELECT TO anon, authenticated
  USING (status = 'published' AND visibility = 'public');

DROP POLICY IF EXISTS "event_locations_public_read" ON public.event_locations;
CREATE POLICY "event_locations_public_read"
  ON public.event_locations
  FOR SELECT TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.events e
      WHERE e.id = event_id AND e.status = 'published' AND e.visibility = 'public'
    )
  );

DROP POLICY IF EXISTS "event_schedules_public_read" ON public.event_schedules;
CREATE POLICY "event_schedules_public_read"
  ON public.event_schedules
  FOR SELECT TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.events e
      WHERE e.id = event_id AND e.status = 'published' AND e.visibility = 'public'
    )
  );

DROP POLICY IF EXISTS "ticket_types_public_read" ON public.ticket_types;
CREATE POLICY "ticket_types_public_read"
  ON public.ticket_types
  FOR SELECT TO anon, authenticated
  USING (
    active = true
    AND EXISTS (
      SELECT 1 FROM public.events e
      WHERE e.id = event_id AND e.status = 'published' AND e.visibility = 'public'
    )
  );

-- 2. Leitura pública de metadados de galerias publicadas (sem expor arquivos privados do Storage)
DROP POLICY IF EXISTS "photo_galleries_public_read" ON public.photo_galleries;
CREATE POLICY "photo_galleries_public_read"
  ON public.photo_galleries
  FOR SELECT TO anon, authenticated
  USING (
    published = true
    AND EXISTS (
      SELECT 1 FROM public.events e
      WHERE e.id = event_id AND e.status = 'published' AND e.visibility = 'public'
    )
  );

DROP POLICY IF EXISTS "photo_assets_public_read" ON public.photo_assets;
CREATE POLICY "photo_assets_public_read"
  ON public.photo_assets
  FOR SELECT TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.photo_galleries pg
      JOIN public.events e ON e.id = pg.event_id
      WHERE pg.id = gallery_id
        AND pg.published = true
        AND e.status = 'published'
        AND e.visibility = 'public'
    )
  );

-- 3. Transferência de titularidade segura pelo comprador (apenas status 'issued')
CREATE OR REPLACE FUNCTION public.transfer_ticket_ownership(
  p_ticket_id uuid,
  p_new_participant_name text,
  p_new_participant_email text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_ticket public.tickets%ROWTYPE;
  v_buyer_id uuid;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Autenticação obrigatória.';
  END IF;

  SELECT t.* INTO v_ticket
  FROM public.tickets t
  WHERE t.id = p_ticket_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Ingresso não encontrado.';
  END IF;

  SELECT o.buyer_user_id INTO v_buyer_id
  FROM public.ticket_orders o
  WHERE o.id = v_ticket.order_id;

  IF v_buyer_id IS DISTINCT FROM v_uid THEN
    RAISE EXCEPTION 'Apenas o comprador original pode transferir a titularidade.';
  END IF;

  IF v_ticket.status <> 'issued' THEN
    RAISE EXCEPTION 'Apenas ingressos ativos (não utilizados) podem ser transferidos.';
  END IF;

  UPDATE public.tickets
  SET
    participant_name = btrim(p_new_participant_name),
    participant_email = lower(btrim(p_new_participant_email))
  WHERE id = v_ticket.id;

  INSERT INTO public.audit_logs (
    organization_id, actor_id, action, target_type, target_id, metadata
  )
  VALUES (
    v_ticket.organization_id,
    v_uid,
    'ticket.ownership_transferred',
    'tickets',
    v_ticket.id::text,
    jsonb_build_object('new_email', lower(btrim(p_new_participant_email)))
  );

  RETURN jsonb_build_object('ok', true, 'ticket_id', v_ticket.id);
END;
$$;

REVOKE ALL ON FUNCTION public.transfer_ticket_ownership(uuid, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.transfer_ticket_ownership(uuid, text, text) TO authenticated;
