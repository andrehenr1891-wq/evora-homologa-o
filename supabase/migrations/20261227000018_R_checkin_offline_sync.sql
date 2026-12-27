-- ============================================================================
-- EVORA — Migration R: Fase 12 (Check-in Offline, Dispositivos e Sincronização)
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.checkin_devices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  device_label text NOT NULL CHECK (char_length(btrim(device_label)) BETWEEN 2 AND 80),
  operator_id uuid NOT NULL REFERENCES public.profiles(id),
  last_synced_at timestamptz,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT checkin_devices_event_label_unique UNIQUE (event_id, device_label)
);

ALTER TABLE public.checkin_devices ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.checkin_devices FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON TABLE public.checkin_devices TO authenticated;
GRANT ALL ON TABLE public.checkin_devices TO service_role;

DROP POLICY IF EXISTS "checkin_devices_select" ON public.checkin_devices;
CREATE POLICY "checkin_devices_select"
  ON public.checkin_devices
  FOR SELECT TO authenticated
  USING (public.has_org_permission(organization_id, 'tickets.checkin.manage'));

CREATE TABLE IF NOT EXISTS public.checkin_sync_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  device_id uuid REFERENCES public.checkin_devices(id) ON DELETE SET NULL,
  operator_id uuid NOT NULL REFERENCES public.profiles(id),
  total_submitted integer NOT NULL DEFAULT 0 CHECK (total_submitted >= 0),
  accepted_count integer NOT NULL DEFAULT 0 CHECK (accepted_count >= 0),
  duplicate_count integer NOT NULL DEFAULT 0 CHECK (duplicate_count >= 0),
  invalid_count integer NOT NULL DEFAULT 0 CHECK (invalid_count >= 0),
  synced_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.checkin_sync_logs ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.checkin_sync_logs FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.checkin_sync_logs TO authenticated;
GRANT ALL ON TABLE public.checkin_sync_logs TO service_role;

DROP POLICY IF EXISTS "checkin_sync_logs_select" ON public.checkin_sync_logs;
CREATE POLICY "checkin_sync_logs_select"
  ON public.checkin_sync_logs
  FOR SELECT TO authenticated
  USING (public.has_org_permission(organization_id, 'tickets.checkin.manage'));

CREATE OR REPLACE FUNCTION public.get_event_checkin_roster(
  p_organization_id uuid,
  p_event_id uuid
)
RETURNS TABLE (
  ticket_id uuid,
  participant_name text,
  ticket_type_name text,
  qr_token_hash_hex text,
  status text,
  checked_in_at timestamptz
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL OR NOT public.has_org_permission(p_organization_id, 'tickets.checkin.manage') THEN
    RAISE EXCEPTION 'Sem permissão para sincronizar lista de credenciamento.';
  END IF;

  RETURN QUERY
  SELECT
    t.id,
    t.participant_name,
    tt.name,
    encode(t.qr_token_hash, 'hex'),
    t.status,
    t.checked_in_at
  FROM public.tickets t
  JOIN public.ticket_types tt ON tt.id = t.ticket_type_id
  WHERE t.organization_id = p_organization_id
    AND t.event_id = p_event_id
  ORDER BY t.participant_name;
END;
$$;

REVOKE ALL ON FUNCTION public.get_event_checkin_roster(uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_event_checkin_roster(uuid, uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.sync_offline_checkins(
  p_organization_id uuid,
  p_event_id uuid,
  p_device_label text,
  p_entries jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_label text := COALESCE(NULLIF(btrim(p_device_label), ''), 'pwa-field');
  v_device_id uuid;
  v_item jsonb;
  v_token text;
  v_hash bytea;
  v_ticket public.tickets%ROWTYPE;
  v_total integer := 0;
  v_accepted integer := 0;
  v_duplicate integer := 0;
  v_invalid integer := 0;
BEGIN
  IF v_uid IS NULL OR NOT public.has_org_permission(p_organization_id, 'tickets.checkin.manage') THEN
    RAISE EXCEPTION 'Sem permissão para sincronizar check-ins.';
  END IF;

  INSERT INTO public.checkin_devices (organization_id, event_id, device_label, operator_id, last_synced_at)
  VALUES (p_organization_id, p_event_id, v_label, v_uid, now())
  ON CONFLICT (event_id, device_label) DO UPDATE
    SET operator_id = v_uid, last_synced_at = now(), active = true
  RETURNING id INTO v_device_id;

  FOR v_item IN SELECT * FROM jsonb_array_elements(COALESCE(p_entries, '[]'::jsonb)) LOOP
    v_total := v_total + 1;
    v_token := btrim(COALESCE(v_item->>'qr_token', ''));
    IF v_token = '' THEN
      v_invalid := v_invalid + 1;
      CONTINUE;
    END IF;

    v_hash := extensions.digest(convert_to(v_token, 'UTF8'), 'sha256');
    SELECT * INTO v_ticket
    FROM public.tickets
    WHERE organization_id = p_organization_id
      AND event_id = p_event_id
      AND qr_token_hash = v_hash
    FOR UPDATE;

    IF NOT FOUND THEN
      v_invalid := v_invalid + 1;
      INSERT INTO public.checkins (organization_id, event_id, ticket_id, operator_id, device_label, result)
      VALUES (p_organization_id, p_event_id, NULL, v_uid, v_label, 'invalid');
    ELSIF v_ticket.status IN ('cancelled', 'refunded') THEN
      v_invalid := v_invalid + 1;
      INSERT INTO public.checkins (organization_id, event_id, ticket_id, operator_id, device_label, result)
      VALUES (p_organization_id, p_event_id, v_ticket.id, v_uid, v_label, 'cancelled');
    ELSIF v_ticket.status = 'checked_in' THEN
      v_duplicate := v_duplicate + 1;
      INSERT INTO public.checkins (organization_id, event_id, ticket_id, operator_id, device_label, result)
      VALUES (p_organization_id, p_event_id, v_ticket.id, v_uid, v_label, 'duplicate');
    ELSE
      v_accepted := v_accepted + 1;
      UPDATE public.tickets
      SET status = 'checked_in', checked_in_at = COALESCE(NULLIF(v_item->>'scanned_at', '')::timestamptz, now())
      WHERE id = v_ticket.id;

      INSERT INTO public.checkins (organization_id, event_id, ticket_id, operator_id, device_label, result)
      VALUES (p_organization_id, p_event_id, v_ticket.id, v_uid, v_label, 'accepted');
    END IF;
  END LOOP;

  INSERT INTO public.checkin_sync_logs (
    organization_id, event_id, device_id, operator_id,
    total_submitted, accepted_count, duplicate_count, invalid_count
  )
  VALUES (
    p_organization_id, p_event_id, v_device_id, v_uid,
    v_total, v_accepted, v_duplicate, v_invalid
  );

  RETURN jsonb_build_object(
    'total_submitted', v_total,
    'accepted_count', v_accepted,
    'duplicate_count', v_duplicate,
    'invalid_count', v_invalid
  );
END;
$$;

REVOKE ALL ON FUNCTION public.sync_offline_checkins(uuid, uuid, text, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.sync_offline_checkins(uuid, uuid, text, jsonb) TO authenticated;
