-- ============================================================================
-- EVORA — Migration H: Fase 4 (Fornecedores e Patrocinadores)
-- ============================================================================
-- Escopo:
--   1. Cadastro de fornecedores e prestadores por organização (suppliers)
--   2. Contratações/propostas de fornecedores por evento (event_supplier_engagements)
--   3. Cadastro de patrocinadores e apoiadores (sponsors)
--   4. Cotas e contratos de patrocínio por evento (sponsorship_contracts)
--   5. Controle de contrapartidas e entregas (sponsorship_deliverables)
--   6. RLS estrito por organization_id + has_org_permission('events.view'/'events.update')
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Fornecedores (suppliers)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.suppliers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 2 AND 160),
  legal_name text,
  tax_id text,
  category text NOT NULL CHECK (char_length(btrim(category)) BETWEEN 2 AND 80),
  email text,
  phone text,
  service_region text,
  notes text,
  active boolean NOT NULL DEFAULT true,
  created_by uuid NOT NULL REFERENCES public.profiles(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS suppliers_org_category_idx
  ON public.suppliers (organization_id, category, active);

ALTER TABLE public.suppliers ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.suppliers FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.suppliers TO authenticated;
GRANT ALL ON TABLE public.suppliers TO service_role;

DROP TRIGGER IF EXISTS trg_suppliers_updated_at ON public.suppliers;
CREATE TRIGGER trg_suppliers_updated_at
  BEFORE UPDATE ON public.suppliers
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

DROP POLICY IF EXISTS "suppliers_select_org" ON public.suppliers;
CREATE POLICY "suppliers_select_org"
  ON public.suppliers
  FOR SELECT TO authenticated
  USING (public.has_org_permission(organization_id, 'events.view'));

DROP POLICY IF EXISTS "suppliers_insert_org" ON public.suppliers;
CREATE POLICY "suppliers_insert_org"
  ON public.suppliers
  FOR INSERT TO authenticated
  WITH CHECK (
    created_by = auth.uid()
    AND public.has_org_permission(organization_id, 'events.update')
  );

DROP POLICY IF EXISTS "suppliers_update_org" ON public.suppliers;
CREATE POLICY "suppliers_update_org"
  ON public.suppliers
  FOR UPDATE TO authenticated
  USING (public.has_org_permission(organization_id, 'events.update'))
  WITH CHECK (public.has_org_permission(organization_id, 'events.update'));

DROP POLICY IF EXISTS "suppliers_delete_org" ON public.suppliers;
CREATE POLICY "suppliers_delete_org"
  ON public.suppliers
  FOR DELETE TO authenticated
  USING (public.has_org_permission(organization_id, 'events.update'));

-- ----------------------------------------------------------------------------
-- 2. Contratações de fornecedores por evento (event_supplier_engagements)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.event_supplier_engagements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  supplier_id uuid NOT NULL REFERENCES public.suppliers(id) ON DELETE RESTRICT,
  service_description text NOT NULL CHECK (char_length(btrim(service_description)) BETWEEN 2 AND 240),
  quoted_amount_cents bigint CHECK (quoted_amount_cents IS NULL OR quoted_amount_cents >= 0),
  contracted_amount_cents bigint CHECK (contracted_amount_cents IS NULL OR contracted_amount_cents >= 0),
  status text NOT NULL DEFAULT 'requested' CHECK (
    status IN ('requested', 'quoted', 'approved', 'contracted', 'in_delivery', 'completed', 'cancelled')
  ),
  notes text,
  created_by uuid NOT NULL REFERENCES public.profiles(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS event_supplier_engagements_event_idx
  ON public.event_supplier_engagements (event_id, status);

ALTER TABLE public.event_supplier_engagements ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.event_supplier_engagements FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.event_supplier_engagements TO authenticated;
GRANT ALL ON TABLE public.event_supplier_engagements TO service_role;

DROP TRIGGER IF EXISTS trg_event_supplier_engagements_updated_at ON public.event_supplier_engagements;
CREATE TRIGGER trg_event_supplier_engagements_updated_at
  BEFORE UPDATE ON public.event_supplier_engagements
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

DROP POLICY IF EXISTS "engagements_select_org" ON public.event_supplier_engagements;
CREATE POLICY "engagements_select_org"
  ON public.event_supplier_engagements
  FOR SELECT TO authenticated
  USING (public.has_org_permission(organization_id, 'events.view'));

DROP POLICY IF EXISTS "engagements_insert_org" ON public.event_supplier_engagements;
CREATE POLICY "engagements_insert_org"
  ON public.event_supplier_engagements
  FOR INSERT TO authenticated
  WITH CHECK (
    created_by = auth.uid()
    AND public.has_org_permission(organization_id, 'events.update')
    AND EXISTS (
      SELECT 1 FROM public.events e
      WHERE e.id = event_id AND e.organization_id = event_supplier_engagements.organization_id
    )
    AND EXISTS (
      SELECT 1 FROM public.suppliers s
      WHERE s.id = supplier_id AND s.organization_id = event_supplier_engagements.organization_id
    )
  );

DROP POLICY IF EXISTS "engagements_update_org" ON public.event_supplier_engagements;
CREATE POLICY "engagements_update_org"
  ON public.event_supplier_engagements
  FOR UPDATE TO authenticated
  USING (public.has_org_permission(organization_id, 'events.update'))
  WITH CHECK (public.has_org_permission(organization_id, 'events.update'));

DROP POLICY IF EXISTS "engagements_delete_org" ON public.event_supplier_engagements;
CREATE POLICY "engagements_delete_org"
  ON public.event_supplier_engagements
  FOR DELETE TO authenticated
  USING (public.has_org_permission(organization_id, 'events.update'));

-- ----------------------------------------------------------------------------
-- 3. Patrocinadores e apoiadores (sponsors)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.sponsors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 2 AND 160),
  contact_name text,
  contact_email text,
  contact_phone text,
  segment text,
  notes text,
  active boolean NOT NULL DEFAULT true,
  created_by uuid NOT NULL REFERENCES public.profiles(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS sponsors_org_idx
  ON public.sponsors (organization_id, active);

ALTER TABLE public.sponsors ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.sponsors FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.sponsors TO authenticated;
GRANT ALL ON TABLE public.sponsors TO service_role;

DROP TRIGGER IF EXISTS trg_sponsors_updated_at ON public.sponsors;
CREATE TRIGGER trg_sponsors_updated_at
  BEFORE UPDATE ON public.sponsors
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

DROP POLICY IF EXISTS "sponsors_select_org" ON public.sponsors;
CREATE POLICY "sponsors_select_org"
  ON public.sponsors
  FOR SELECT TO authenticated
  USING (public.has_org_permission(organization_id, 'events.view'));

DROP POLICY IF EXISTS "sponsors_insert_org" ON public.sponsors;
CREATE POLICY "sponsors_insert_org"
  ON public.sponsors
  FOR INSERT TO authenticated
  WITH CHECK (
    created_by = auth.uid()
    AND public.has_org_permission(organization_id, 'events.update')
  );

DROP POLICY IF EXISTS "sponsors_update_org" ON public.sponsors;
CREATE POLICY "sponsors_update_org"
  ON public.sponsors
  FOR UPDATE TO authenticated
  USING (public.has_org_permission(organization_id, 'events.update'))
  WITH CHECK (public.has_org_permission(organization_id, 'events.update'));

DROP POLICY IF EXISTS "sponsors_delete_org" ON public.sponsors;
CREATE POLICY "sponsors_delete_org"
  ON public.sponsors
  FOR DELETE TO authenticated
  USING (public.has_org_permission(organization_id, 'events.update'));

-- ----------------------------------------------------------------------------
-- 4. Contratos / Cotas de patrocínio (sponsorship_contracts)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.sponsorship_contracts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  sponsor_id uuid NOT NULL REFERENCES public.sponsors(id) ON DELETE RESTRICT,
  package_name text NOT NULL CHECK (char_length(btrim(package_name)) BETWEEN 2 AND 120),
  amount_cents bigint NOT NULL DEFAULT 0 CHECK (amount_cents >= 0),
  status text NOT NULL DEFAULT 'prospecting' CHECK (
    status IN ('prospecting', 'proposal_sent', 'negotiating', 'signed', 'cancelled')
  ),
  created_by uuid NOT NULL REFERENCES public.profiles(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS sponsorship_contracts_event_idx
  ON public.sponsorship_contracts (event_id, status);

ALTER TABLE public.sponsorship_contracts ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.sponsorship_contracts FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.sponsorship_contracts TO authenticated;
GRANT ALL ON TABLE public.sponsorship_contracts TO service_role;

DROP TRIGGER IF EXISTS trg_sponsorship_contracts_updated_at ON public.sponsorship_contracts;
CREATE TRIGGER trg_sponsorship_contracts_updated_at
  BEFORE UPDATE ON public.sponsorship_contracts
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

DROP POLICY IF EXISTS "sponsorship_contracts_select_org" ON public.sponsorship_contracts;
CREATE POLICY "sponsorship_contracts_select_org"
  ON public.sponsorship_contracts
  FOR SELECT TO authenticated
  USING (public.has_org_permission(organization_id, 'events.view'));

DROP POLICY IF EXISTS "sponsorship_contracts_insert_org" ON public.sponsorship_contracts;
CREATE POLICY "sponsorship_contracts_insert_org"
  ON public.sponsorship_contracts
  FOR INSERT TO authenticated
  WITH CHECK (
    created_by = auth.uid()
    AND public.has_org_permission(organization_id, 'events.update')
    AND EXISTS (
      SELECT 1 FROM public.events e
      WHERE e.id = event_id AND e.organization_id = sponsorship_contracts.organization_id
    )
    AND EXISTS (
      SELECT 1 FROM public.sponsors sp
      WHERE sp.id = sponsor_id AND sp.organization_id = sponsorship_contracts.organization_id
    )
  );

DROP POLICY IF EXISTS "sponsorship_contracts_update_org" ON public.sponsorship_contracts;
CREATE POLICY "sponsorship_contracts_update_org"
  ON public.sponsorship_contracts
  FOR UPDATE TO authenticated
  USING (public.has_org_permission(organization_id, 'events.update'))
  WITH CHECK (public.has_org_permission(organization_id, 'events.update'));

DROP POLICY IF EXISTS "sponsorship_contracts_delete_org" ON public.sponsorship_contracts;
CREATE POLICY "sponsorship_contracts_delete_org"
  ON public.sponsorship_contracts
  FOR DELETE TO authenticated
  USING (public.has_org_permission(organization_id, 'events.update'));

-- ----------------------------------------------------------------------------
-- 5. Entregas e contrapartidas de patrocínio (sponsorship_deliverables)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.sponsorship_deliverables (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  contract_id uuid NOT NULL REFERENCES public.sponsorship_contracts(id) ON DELETE CASCADE,
  title text NOT NULL CHECK (char_length(btrim(title)) BETWEEN 2 AND 160),
  due_at timestamptz,
  status text NOT NULL DEFAULT 'pending' CHECK (
    status IN ('pending', 'in_progress', 'delivered', 'approved')
  ),
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS sponsorship_deliverables_contract_idx
  ON public.sponsorship_deliverables (contract_id, status);

ALTER TABLE public.sponsorship_deliverables ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.sponsorship_deliverables FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.sponsorship_deliverables TO authenticated;
GRANT ALL ON TABLE public.sponsorship_deliverables TO service_role;

DROP TRIGGER IF EXISTS trg_sponsorship_deliverables_updated_at ON public.sponsorship_deliverables;
CREATE TRIGGER trg_sponsorship_deliverables_updated_at
  BEFORE UPDATE ON public.sponsorship_deliverables
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

DROP POLICY IF EXISTS "deliverables_select_org" ON public.sponsorship_deliverables;
CREATE POLICY "deliverables_select_org"
  ON public.sponsorship_deliverables
  FOR SELECT TO authenticated
  USING (public.has_org_permission(organization_id, 'events.view'));

DROP POLICY IF EXISTS "deliverables_insert_org" ON public.sponsorship_deliverables;
CREATE POLICY "deliverables_insert_org"
  ON public.sponsorship_deliverables
  FOR INSERT TO authenticated
  WITH CHECK (
    public.has_org_permission(organization_id, 'events.update')
    AND EXISTS (
      SELECT 1 FROM public.sponsorship_contracts sc
      WHERE sc.id = contract_id AND sc.organization_id = sponsorship_deliverables.organization_id
    )
  );

DROP POLICY IF EXISTS "deliverables_update_org" ON public.sponsorship_deliverables;
CREATE POLICY "deliverables_update_org"
  ON public.sponsorship_deliverables
  FOR UPDATE TO authenticated
  USING (public.has_org_permission(organization_id, 'events.update'))
  WITH CHECK (public.has_org_permission(organization_id, 'events.update'));

DROP POLICY IF EXISTS "deliverables_delete_org" ON public.sponsorship_deliverables;
CREATE POLICY "deliverables_delete_org"
  ON public.sponsorship_deliverables
  FOR DELETE TO authenticated
  USING (public.has_org_permission(organization_id, 'events.update'));
