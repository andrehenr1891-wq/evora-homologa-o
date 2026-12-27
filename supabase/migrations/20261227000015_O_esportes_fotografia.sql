-- ============================================================================
-- EVORA — Migration O: Fase 8 (Eventos Esportivos e Fotografia Digital)
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Categorias esportivas (sports_categories)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.sports_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 2 AND 120),
  modality text NOT NULL CHECK (char_length(btrim(modality)) BETWEEN 2 AND 80),
  distance_km numeric(7, 2) CHECK (distance_km IS NULL OR distance_km > 0),
  min_age integer CHECK (min_age IS NULL OR min_age >= 0),
  max_age integer CHECK (max_age IS NULL OR max_age >= 0),
  created_by uuid NOT NULL REFERENCES public.profiles(id),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS sports_categories_event_idx
  ON public.sports_categories (event_id);

ALTER TABLE public.sports_categories ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.sports_categories FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.sports_categories TO authenticated;
GRANT ALL ON TABLE public.sports_categories TO service_role;

DROP POLICY IF EXISTS "sports_categories_select" ON public.sports_categories;
CREATE POLICY "sports_categories_select"
  ON public.sports_categories
  FOR SELECT TO authenticated
  USING (public.has_org_permission(organization_id, 'events.view'));

DROP POLICY IF EXISTS "sports_categories_manage" ON public.sports_categories;
CREATE POLICY "sports_categories_manage"
  ON public.sports_categories
  FOR ALL TO authenticated
  USING (public.has_org_permission(organization_id, 'events.update'))
  WITH CHECK (
    public.has_org_permission(organization_id, 'events.update')
    AND EXISTS (
      SELECT 1 FROM public.events e
      WHERE e.id = event_id AND e.organization_id = sports_categories.organization_id
    )
  );

-- ----------------------------------------------------------------------------
-- 2. Inscrições esportivas, numeração de peito, kits e resultados
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.sports_registrations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  category_id uuid NOT NULL REFERENCES public.sports_categories(id) ON DELETE RESTRICT,
  athlete_name text NOT NULL CHECK (char_length(btrim(athlete_name)) BETWEEN 2 AND 160),
  athlete_email text,
  team_name text,
  tshirt_size text CHECK (tshirt_size IS NULL OR tshirt_size IN ('PP', 'P', 'M', 'G', 'GG', 'XG')),
  bib_number integer CHECK (bib_number IS NULL OR bib_number > 0),
  kit_picked_up_at timestamptz,
  finish_time_ms integer CHECK (finish_time_ms IS NULL OR finish_time_ms > 0),
  overall_rank integer CHECK (overall_rank IS NULL OR overall_rank > 0),
  created_by uuid NOT NULL REFERENCES public.profiles(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT sports_reg_event_bib_unique UNIQUE (event_id, bib_number)
);

CREATE INDEX IF NOT EXISTS sports_registrations_event_idx
  ON public.sports_registrations (event_id, category_id, bib_number);

ALTER TABLE public.sports_registrations ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.sports_registrations FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.sports_registrations TO authenticated;
GRANT ALL ON TABLE public.sports_registrations TO service_role;

DROP TRIGGER IF EXISTS trg_sports_registrations_updated_at ON public.sports_registrations;
CREATE TRIGGER trg_sports_registrations_updated_at
  BEFORE UPDATE ON public.sports_registrations
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

DROP POLICY IF EXISTS "sports_registrations_select" ON public.sports_registrations;
CREATE POLICY "sports_registrations_select"
  ON public.sports_registrations
  FOR SELECT TO authenticated
  USING (public.has_org_permission(organization_id, 'events.view'));

DROP POLICY IF EXISTS "sports_registrations_manage" ON public.sports_registrations;
CREATE POLICY "sports_registrations_manage"
  ON public.sports_registrations
  FOR ALL TO authenticated
  USING (public.has_org_permission(organization_id, 'events.update'))
  WITH CHECK (
    public.has_org_permission(organization_id, 'events.update')
    AND EXISTS (
      SELECT 1 FROM public.sports_categories sc
      WHERE sc.id = category_id
        AND sc.event_id = sports_registrations.event_id
        AND sc.organization_id = sports_registrations.organization_id
    )
  );

-- ----------------------------------------------------------------------------
-- 3. Galerias e ativos fotográficos (sem reconhecimento facial biométrico)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.photo_galleries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  title text NOT NULL CHECK (char_length(btrim(title)) BETWEEN 2 AND 160),
  description text,
  commission_rate_bps integer NOT NULL DEFAULT 0 CHECK (commission_rate_bps BETWEEN 0 AND 5000),
  published boolean NOT NULL DEFAULT false,
  created_by uuid NOT NULL REFERENCES public.profiles(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.photo_galleries ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.photo_galleries FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.photo_galleries TO authenticated;
GRANT ALL ON TABLE public.photo_galleries TO service_role;

DROP TRIGGER IF EXISTS trg_photo_galleries_updated_at ON public.photo_galleries;
CREATE TRIGGER trg_photo_galleries_updated_at
  BEFORE UPDATE ON public.photo_galleries
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

DROP POLICY IF EXISTS "photo_galleries_select" ON public.photo_galleries;
CREATE POLICY "photo_galleries_select"
  ON public.photo_galleries
  FOR SELECT TO authenticated
  USING (
    published = true
    OR public.has_org_permission(organization_id, 'events.view')
  );

DROP POLICY IF EXISTS "photo_galleries_manage" ON public.photo_galleries;
CREATE POLICY "photo_galleries_manage"
  ON public.photo_galleries
  FOR ALL TO authenticated
  USING (public.has_org_permission(organization_id, 'events.update'))
  WITH CHECK (
    public.has_org_permission(organization_id, 'events.update')
    AND EXISTS (
      SELECT 1 FROM public.events e
      WHERE e.id = event_id AND e.organization_id = photo_galleries.organization_id
    )
  );

CREATE TABLE IF NOT EXISTS public.photo_assets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  gallery_id uuid NOT NULL REFERENCES public.photo_galleries(id) ON DELETE CASCADE,
  title text NOT NULL CHECK (char_length(btrim(title)) BETWEEN 2 AND 160),
  bib_tag text,
  storage_path text NOT NULL UNIQUE,
  price_cents bigint NOT NULL DEFAULT 0 CHECK (price_cents >= 0),
  uploaded_by uuid NOT NULL REFERENCES public.profiles(id),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS photo_assets_gallery_bib_idx
  ON public.photo_assets (gallery_id, bib_tag);

ALTER TABLE public.photo_assets ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.photo_assets FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, DELETE ON TABLE public.photo_assets TO authenticated;
GRANT ALL ON TABLE public.photo_assets TO service_role;

DROP POLICY IF EXISTS "photo_assets_select" ON public.photo_assets;
CREATE POLICY "photo_assets_select"
  ON public.photo_assets
  FOR SELECT TO authenticated
  USING (
    public.has_org_permission(organization_id, 'events.view')
    OR EXISTS (
      SELECT 1 FROM public.photo_galleries pg
      WHERE pg.id = gallery_id AND pg.published = true
    )
  );

DROP POLICY IF EXISTS "photo_assets_manage" ON public.photo_assets;
CREATE POLICY "photo_assets_manage"
  ON public.photo_assets
  FOR ALL TO authenticated
  USING (public.has_org_permission(organization_id, 'events.update'))
  WITH CHECK (
    uploaded_by = auth.uid()
    AND public.has_org_permission(organization_id, 'events.update')
    AND EXISTS (
      SELECT 1 FROM public.photo_galleries pg
      WHERE pg.id = gallery_id AND pg.organization_id = photo_assets.organization_id
    )
  );

CREATE TABLE IF NOT EXISTS public.photo_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  asset_id uuid NOT NULL REFERENCES public.photo_assets(id) ON DELETE RESTRICT,
  buyer_user_id uuid NOT NULL REFERENCES public.profiles(id),
  amount_cents bigint NOT NULL CHECK (amount_cents >= 0),
  status text NOT NULL DEFAULT 'pending_payment' CHECK (
    status IN ('pending_payment', 'paid', 'cancelled')
  ),
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.photo_orders ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.photo_orders FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT ON TABLE public.photo_orders TO authenticated;
GRANT ALL ON TABLE public.photo_orders TO service_role;

DROP POLICY IF EXISTS "photo_orders_select" ON public.photo_orders;
CREATE POLICY "photo_orders_select"
  ON public.photo_orders
  FOR SELECT TO authenticated
  USING (
    buyer_user_id = auth.uid()
    OR public.has_org_permission(organization_id, 'events.view')
  );

DROP POLICY IF EXISTS "photo_orders_insert" ON public.photo_orders;
CREATE POLICY "photo_orders_insert"
  ON public.photo_orders
  FOR INSERT TO authenticated
  WITH CHECK (
    buyer_user_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.photo_assets pa
      WHERE pa.id = asset_id
        AND pa.organization_id = photo_orders.organization_id
        AND amount_cents = pa.price_cents
        AND (
          (pa.price_cents = 0 AND status = 'paid')
          OR (pa.price_cents > 0 AND status = 'pending_payment')
        )
    )
  );

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'event-photos',
  'event-photos',
  false,
  20971520,
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "event_photos_storage_select" ON storage.objects;
CREATE POLICY "event_photos_storage_select"
  ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'event-photos'
    AND (storage.foldername(name))[1] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    AND public.has_org_permission((storage.foldername(name))[1]::uuid, 'events.view')
  );

DROP POLICY IF EXISTS "event_photos_storage_insert" ON storage.objects;
CREATE POLICY "event_photos_storage_insert"
  ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'event-photos'
    AND (storage.foldername(name))[1] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    AND public.has_org_permission((storage.foldername(name))[1]::uuid, 'events.update')
  );
