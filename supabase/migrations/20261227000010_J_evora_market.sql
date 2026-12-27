-- ============================================================================
-- EVORA — Migration J: Fase 6 (EVORA Market — Marketplace)
-- ============================================================================
-- Escopo:
--   1. Categorias do marketplace (marketplace_categories)
--   2. Anúncios / serviços publicados por organizações fornecedoras (marketplace_listings)
--   3. Pedidos, solicitações de orçamento, propostas e comissões aceitas (marketplace_orders)
--   4. Avaliações pós-conclusão (marketplace_reviews)
--   5. RLS estrito por tenant comprador/vendedor + catálogo publicado para autenticados
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Categorias do marketplace (marketplace_categories)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.marketplace_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  name text NOT NULL UNIQUE,
  description text,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.marketplace_categories ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.marketplace_categories FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.marketplace_categories TO anon, authenticated;
GRANT ALL ON TABLE public.marketplace_categories TO service_role;

DROP POLICY IF EXISTS "marketplace_categories_read" ON public.marketplace_categories;
CREATE POLICY "marketplace_categories_read"
  ON public.marketplace_categories
  FOR SELECT TO anon, authenticated
  USING (active = true);

INSERT INTO public.marketplace_categories (slug, name, description) VALUES
  ('estrutura', 'Estrutura e Palcos', 'Palcos, tendas, gradis, geradores e mobiliário'),
  ('audiovisual-foto', 'Audiovisual e Fotografia', 'Som, iluminação, LED, fotografia e filmagem'),
  ('seguranca', 'Segurança e Brigada', 'Segurança patrimonial, controle de acesso e brigadistas'),
  ('buffet-catering', 'Buffet e Catering', 'Alimentação, coffee break, bares e bebidas'),
  ('decoracao', 'Decoração e Cenografia', 'Ambientação, paisagismo e cenografia'),
  ('comunicacao-visual', 'Comunicação Visual e Gráfica', 'Banners, pórticos, sinalização e credenciais'),
  ('locacao-equipamentos', 'Locação de Equipamentos', 'Rádios, totens, coletores e infraestrutura técnica'),
  ('producao-executiva', 'Produção e Apoio Operacional', 'Staff, recepção, logística e coordenação')
ON CONFLICT (slug) DO NOTHING;

-- ----------------------------------------------------------------------------
-- 2. Anúncios de serviços (marketplace_listings)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.marketplace_listings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  supplier_id uuid REFERENCES public.suppliers(id) ON DELETE SET NULL,
  category_id uuid REFERENCES public.marketplace_categories(id) ON DELETE SET NULL,
  title text NOT NULL CHECK (char_length(btrim(title)) BETWEEN 2 AND 160),
  description text NOT NULL CHECK (char_length(btrim(description)) BETWEEN 5 AND 4000),
  service_region text,
  pricing_mode text NOT NULL DEFAULT 'quote_only' CHECK (
    pricing_mode IN ('quote_only', 'fixed_from', 'hourly')
  ),
  base_price_cents bigint CHECK (base_price_cents IS NULL OR base_price_cents >= 0),
  commission_rate_bps integer NOT NULL DEFAULT 0 CHECK (commission_rate_bps BETWEEN 0 AND 5000),
  published boolean NOT NULL DEFAULT false,
  created_by uuid NOT NULL REFERENCES public.profiles(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS marketplace_listings_pub_idx
  ON public.marketplace_listings (published, category_id, created_at DESC);

ALTER TABLE public.marketplace_listings ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.marketplace_listings FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.marketplace_listings TO authenticated;
GRANT ALL ON TABLE public.marketplace_listings TO service_role;

DROP TRIGGER IF EXISTS trg_marketplace_listings_updated_at ON public.marketplace_listings;
CREATE TRIGGER trg_marketplace_listings_updated_at
  BEFORE UPDATE ON public.marketplace_listings
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

DROP POLICY IF EXISTS "marketplace_listings_select" ON public.marketplace_listings;
CREATE POLICY "marketplace_listings_select"
  ON public.marketplace_listings
  FOR SELECT TO authenticated
  USING (
    published = true
    OR public.has_org_permission(organization_id, 'marketplace.view')
  );

DROP POLICY IF EXISTS "marketplace_listings_insert" ON public.marketplace_listings;
CREATE POLICY "marketplace_listings_insert"
  ON public.marketplace_listings
  FOR INSERT TO authenticated
  WITH CHECK (
    created_by = auth.uid()
    AND public.has_org_permission(organization_id, 'marketplace.manage')
  );

DROP POLICY IF EXISTS "marketplace_listings_update" ON public.marketplace_listings;
CREATE POLICY "marketplace_listings_update"
  ON public.marketplace_listings
  FOR UPDATE TO authenticated
  USING (public.has_org_permission(organization_id, 'marketplace.manage'))
  WITH CHECK (public.has_org_permission(organization_id, 'marketplace.manage'));

DROP POLICY IF EXISTS "marketplace_listings_delete" ON public.marketplace_listings;
CREATE POLICY "marketplace_listings_delete"
  ON public.marketplace_listings
  FOR DELETE TO authenticated
  USING (public.has_org_permission(organization_id, 'marketplace.manage'));

-- ----------------------------------------------------------------------------
-- 3. Pedidos, propostas e comissões (marketplace_orders)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.marketplace_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  buyer_organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  seller_organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE RESTRICT,
  listing_id uuid NOT NULL REFERENCES public.marketplace_listings(id) ON DELETE RESTRICT,
  event_id uuid REFERENCES public.events(id) ON DELETE SET NULL,
  request_notes text NOT NULL CHECK (char_length(btrim(request_notes)) BETWEEN 5 AND 2000),
  proposed_amount_cents bigint CHECK (proposed_amount_cents IS NULL OR proposed_amount_cents >= 0),
  commission_rate_bps integer NOT NULL DEFAULT 0 CHECK (commission_rate_bps BETWEEN 0 AND 5000),
  commission_amount_cents bigint NOT NULL DEFAULT 0 CHECK (commission_amount_cents >= 0),
  terms_accepted boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'quote_requested' CHECK (
    status IN ('quote_requested', 'proposal_sent', 'accepted', 'in_progress', 'completed', 'declined', 'cancelled')
  ),
  created_by uuid NOT NULL REFERENCES public.profiles(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS marketplace_orders_buyer_idx
  ON public.marketplace_orders (buyer_organization_id, status, created_at DESC);

CREATE INDEX IF NOT EXISTS marketplace_orders_seller_idx
  ON public.marketplace_orders (seller_organization_id, status, created_at DESC);

ALTER TABLE public.marketplace_orders ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.marketplace_orders FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON TABLE public.marketplace_orders TO authenticated;
GRANT ALL ON TABLE public.marketplace_orders TO service_role;

DROP TRIGGER IF EXISTS trg_marketplace_orders_updated_at ON public.marketplace_orders;
CREATE TRIGGER trg_marketplace_orders_updated_at
  BEFORE UPDATE ON public.marketplace_orders
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

DROP POLICY IF EXISTS "marketplace_orders_select" ON public.marketplace_orders;
CREATE POLICY "marketplace_orders_select"
  ON public.marketplace_orders
  FOR SELECT TO authenticated
  USING (
    public.has_org_permission(buyer_organization_id, 'marketplace.view')
    OR public.has_org_permission(seller_organization_id, 'marketplace.view')
  );

DROP POLICY IF EXISTS "marketplace_orders_insert" ON public.marketplace_orders;
CREATE POLICY "marketplace_orders_insert"
  ON public.marketplace_orders
  FOR INSERT TO authenticated
  WITH CHECK (
    created_by = auth.uid()
    AND public.has_org_permission(buyer_organization_id, 'marketplace.orders.manage')
    AND EXISTS (
      SELECT 1 FROM public.marketplace_listings ml
      WHERE ml.id = listing_id
        AND ml.published = true
        AND ml.organization_id = seller_organization_id
    )
    AND (
      event_id IS NULL OR EXISTS (
        SELECT 1 FROM public.events e
        WHERE e.id = event_id AND e.organization_id = buyer_organization_id
      )
    )
  );

DROP POLICY IF EXISTS "marketplace_orders_update" ON public.marketplace_orders;
CREATE POLICY "marketplace_orders_update"
  ON public.marketplace_orders
  FOR UPDATE TO authenticated
  USING (
    public.has_org_permission(buyer_organization_id, 'marketplace.orders.manage')
    OR public.has_org_permission(seller_organization_id, 'marketplace.manage')
  )
  WITH CHECK (
    public.has_org_permission(buyer_organization_id, 'marketplace.orders.manage')
    OR public.has_org_permission(seller_organization_id, 'marketplace.manage')
  );

-- ----------------------------------------------------------------------------
-- 4. Avaliações (marketplace_reviews)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.marketplace_reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL UNIQUE REFERENCES public.marketplace_orders(id) ON DELETE CASCADE,
  buyer_organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  listing_id uuid NOT NULL REFERENCES public.marketplace_listings(id) ON DELETE CASCADE,
  rating integer NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment text,
  created_by uuid NOT NULL REFERENCES public.profiles(id),
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.marketplace_reviews ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.marketplace_reviews FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT ON TABLE public.marketplace_reviews TO authenticated;
GRANT ALL ON TABLE public.marketplace_reviews TO service_role;

DROP POLICY IF EXISTS "marketplace_reviews_select" ON public.marketplace_reviews;
CREATE POLICY "marketplace_reviews_select"
  ON public.marketplace_reviews
  FOR SELECT TO authenticated
  USING (true);

DROP POLICY IF EXISTS "marketplace_reviews_insert" ON public.marketplace_reviews;
CREATE POLICY "marketplace_reviews_insert"
  ON public.marketplace_reviews
  FOR INSERT TO authenticated
  WITH CHECK (
    created_by = auth.uid()
    AND public.has_org_permission(buyer_organization_id, 'marketplace.orders.manage')
    AND EXISTS (
      SELECT 1 FROM public.marketplace_orders mo
      WHERE mo.id = order_id
        AND mo.buyer_organization_id = buyer_organization_id
        AND mo.listing_id = listing_id
        AND mo.status = 'completed'
    )
  );
