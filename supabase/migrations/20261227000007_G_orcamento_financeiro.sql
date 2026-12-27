-- ============================================================================
-- EVORA — Migration G: Fase 3 (Orçamento e Financeiro)
-- ============================================================================
-- Escopo:
--   1. Orçamentos por evento e organização (budgets)
--   2. Itens de orçamento com previsto x realizado em centavos (budget_items)
--   3. Contas financeiras por organização (financial_accounts)
--   4. Lançamentos financeiros, contas a pagar/receber e separação GMV/Receita (financial_transactions)
--   5. RLS estrito por organization_id + has_org_permission('finance.*')
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Orçamentos (budgets)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.budgets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  title text NOT NULL CHECK (char_length(btrim(title)) BETWEEN 2 AND 160),
  status text NOT NULL DEFAULT 'draft' CHECK (
    status IN ('draft', 'pending_approval', 'approved', 'archived')
  ),
  tax_rate_bps integer NOT NULL DEFAULT 0 CHECK (tax_rate_bps BETWEEN 0 AND 10000),
  notes text,
  approved_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  approved_at timestamptz,
  created_by uuid NOT NULL REFERENCES public.profiles(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS budgets_org_event_idx
  ON public.budgets (organization_id, event_id, created_at DESC);

ALTER TABLE public.budgets ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.budgets FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.budgets TO authenticated;
GRANT ALL ON TABLE public.budgets TO service_role;

DROP TRIGGER IF EXISTS trg_budgets_updated_at ON public.budgets;
CREATE TRIGGER trg_budgets_updated_at
  BEFORE UPDATE ON public.budgets
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

DROP POLICY IF EXISTS "budgets_select_org" ON public.budgets;
CREATE POLICY "budgets_select_org"
  ON public.budgets
  FOR SELECT TO authenticated
  USING (public.has_org_permission(organization_id, 'finance.view'));

DROP POLICY IF EXISTS "budgets_insert_org" ON public.budgets;
CREATE POLICY "budgets_insert_org"
  ON public.budgets
  FOR INSERT TO authenticated
  WITH CHECK (
    created_by = auth.uid()
    AND public.has_org_permission(organization_id, 'finance.manage')
    AND EXISTS (
      SELECT 1 FROM public.events e
      WHERE e.id = event_id AND e.organization_id = budgets.organization_id
    )
  );

DROP POLICY IF EXISTS "budgets_update_org" ON public.budgets;
CREATE POLICY "budgets_update_org"
  ON public.budgets
  FOR UPDATE TO authenticated
  USING (public.has_org_permission(organization_id, 'finance.manage'))
  WITH CHECK (public.has_org_permission(organization_id, 'finance.manage'));

DROP POLICY IF EXISTS "budgets_delete_org" ON public.budgets;
CREATE POLICY "budgets_delete_org"
  ON public.budgets
  FOR DELETE TO authenticated
  USING (public.has_org_permission(organization_id, 'finance.manage'));

-- ----------------------------------------------------------------------------
-- 2. Itens de orçamento (budget_items)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.budget_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  budget_id uuid NOT NULL REFERENCES public.budgets(id) ON DELETE CASCADE,
  category text NOT NULL CHECK (
    category IN (
      'structure',
      'venue',
      'catering',
      'communication',
      'marketing',
      'team',
      'security',
      'technology',
      'transport',
      'lodging',
      'audiovisual',
      'services',
      'other'
    )
  ),
  description text NOT NULL CHECK (char_length(btrim(description)) BETWEEN 2 AND 240),
  quantity numeric(12, 2) NOT NULL DEFAULT 1 CHECK (quantity > 0),
  unit_cost_cents bigint NOT NULL DEFAULT 0 CHECK (unit_cost_cents >= 0),
  actual_cost_cents bigint NOT NULL DEFAULT 0 CHECK (actual_cost_cents >= 0),
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS budget_items_budget_idx
  ON public.budget_items (budget_id, category);

ALTER TABLE public.budget_items ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.budget_items FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.budget_items TO authenticated;
GRANT ALL ON TABLE public.budget_items TO service_role;

DROP TRIGGER IF EXISTS trg_budget_items_updated_at ON public.budget_items;
CREATE TRIGGER trg_budget_items_updated_at
  BEFORE UPDATE ON public.budget_items
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

DROP POLICY IF EXISTS "budget_items_select_org" ON public.budget_items;
CREATE POLICY "budget_items_select_org"
  ON public.budget_items
  FOR SELECT TO authenticated
  USING (public.has_org_permission(organization_id, 'finance.view'));

DROP POLICY IF EXISTS "budget_items_insert_org" ON public.budget_items;
CREATE POLICY "budget_items_insert_org"
  ON public.budget_items
  FOR INSERT TO authenticated
  WITH CHECK (
    public.has_org_permission(organization_id, 'finance.manage')
    AND EXISTS (
      SELECT 1 FROM public.budgets b
      WHERE b.id = budget_id AND b.organization_id = budget_items.organization_id
    )
  );

DROP POLICY IF EXISTS "budget_items_update_org" ON public.budget_items;
CREATE POLICY "budget_items_update_org"
  ON public.budget_items
  FOR UPDATE TO authenticated
  USING (public.has_org_permission(organization_id, 'finance.manage'))
  WITH CHECK (public.has_org_permission(organization_id, 'finance.manage'));

DROP POLICY IF EXISTS "budget_items_delete_org" ON public.budget_items;
CREATE POLICY "budget_items_delete_org"
  ON public.budget_items
  FOR DELETE TO authenticated
  USING (public.has_org_permission(organization_id, 'finance.manage'));

-- ----------------------------------------------------------------------------
-- 3. Contas financeiras (financial_accounts)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.financial_accounts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 2 AND 120),
  account_type text NOT NULL DEFAULT 'checking' CHECK (
    account_type IN ('checking', 'savings', 'cash', 'gateway_clearing', 'other')
  ),
  currency text NOT NULL DEFAULT 'BRL' CHECK (char_length(currency) = 3),
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT financial_accounts_org_name_unique UNIQUE (organization_id, name)
);

ALTER TABLE public.financial_accounts ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.financial_accounts FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.financial_accounts TO authenticated;
GRANT ALL ON TABLE public.financial_accounts TO service_role;

DROP TRIGGER IF EXISTS trg_financial_accounts_updated_at ON public.financial_accounts;
CREATE TRIGGER trg_financial_accounts_updated_at
  BEFORE UPDATE ON public.financial_accounts
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

DROP POLICY IF EXISTS "financial_accounts_select_org" ON public.financial_accounts;
CREATE POLICY "financial_accounts_select_org"
  ON public.financial_accounts
  FOR SELECT TO authenticated
  USING (public.has_org_permission(organization_id, 'finance.view'));

DROP POLICY IF EXISTS "financial_accounts_insert_org" ON public.financial_accounts;
CREATE POLICY "financial_accounts_insert_org"
  ON public.financial_accounts
  FOR INSERT TO authenticated
  WITH CHECK (public.has_org_permission(organization_id, 'finance.manage'));

DROP POLICY IF EXISTS "financial_accounts_update_org" ON public.financial_accounts;
CREATE POLICY "financial_accounts_update_org"
  ON public.financial_accounts
  FOR UPDATE TO authenticated
  USING (public.has_org_permission(organization_id, 'finance.manage'))
  WITH CHECK (public.has_org_permission(organization_id, 'finance.manage'));

DROP POLICY IF EXISTS "financial_accounts_delete_org" ON public.financial_accounts;
CREATE POLICY "financial_accounts_delete_org"
  ON public.financial_accounts
  FOR DELETE TO authenticated
  USING (public.has_org_permission(organization_id, 'finance.manage'));

-- ----------------------------------------------------------------------------
-- 4. Lançamentos financeiros (financial_transactions)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.financial_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  event_id uuid REFERENCES public.events(id) ON DELETE SET NULL,
  account_id uuid NOT NULL REFERENCES public.financial_accounts(id) ON DELETE RESTRICT,
  budget_item_id uuid REFERENCES public.budget_items(id) ON DELETE SET NULL,
  direction text NOT NULL CHECK (direction IN ('inflow', 'outflow')),
  revenue_bucket text NOT NULL CHECK (
    revenue_bucket IN (
      'organizer_revenue',
      'gmv_gross',
      'evora_fee',
      'supplier_payout',
      'payment_fee',
      'refund',
      'chargeback',
      'operational_expense'
    )
  ),
  category text NOT NULL CHECK (char_length(btrim(category)) BETWEEN 2 AND 80),
  cost_center text,
  description text NOT NULL CHECK (char_length(btrim(description)) BETWEEN 2 AND 240),
  amount_cents bigint NOT NULL CHECK (amount_cents > 0),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'settled', 'cancelled')),
  due_date date NOT NULL DEFAULT CURRENT_DATE,
  settled_at timestamptz,
  created_by uuid NOT NULL REFERENCES public.profiles(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS financial_transactions_org_due_idx
  ON public.financial_transactions (organization_id, status, due_date DESC);

CREATE INDEX IF NOT EXISTS financial_transactions_event_idx
  ON public.financial_transactions (event_id, direction, status);

ALTER TABLE public.financial_transactions ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.financial_transactions FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.financial_transactions TO authenticated;
GRANT ALL ON TABLE public.financial_transactions TO service_role;

DROP TRIGGER IF EXISTS trg_financial_transactions_updated_at ON public.financial_transactions;
CREATE TRIGGER trg_financial_transactions_updated_at
  BEFORE UPDATE ON public.financial_transactions
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

DROP POLICY IF EXISTS "financial_transactions_select_org" ON public.financial_transactions;
CREATE POLICY "financial_transactions_select_org"
  ON public.financial_transactions
  FOR SELECT TO authenticated
  USING (public.has_org_permission(organization_id, 'finance.view'));

DROP POLICY IF EXISTS "financial_transactions_insert_org" ON public.financial_transactions;
CREATE POLICY "financial_transactions_insert_org"
  ON public.financial_transactions
  FOR INSERT TO authenticated
  WITH CHECK (
    created_by = auth.uid()
    AND public.has_org_permission(organization_id, 'finance.manage')
    AND EXISTS (
      SELECT 1 FROM public.financial_accounts fa
      WHERE fa.id = account_id AND fa.organization_id = financial_transactions.organization_id
    )
    AND (
      event_id IS NULL OR EXISTS (
        SELECT 1 FROM public.events e
        WHERE e.id = event_id AND e.organization_id = financial_transactions.organization_id
      )
    )
  );

DROP POLICY IF EXISTS "financial_transactions_update_org" ON public.financial_transactions;
CREATE POLICY "financial_transactions_update_org"
  ON public.financial_transactions
  FOR UPDATE TO authenticated
  USING (public.has_org_permission(organization_id, 'finance.manage'))
  WITH CHECK (public.has_org_permission(organization_id, 'finance.manage'));

DROP POLICY IF EXISTS "financial_transactions_delete_org" ON public.financial_transactions;
CREATE POLICY "financial_transactions_delete_org"
  ON public.financial_transactions
  FOR DELETE TO authenticated
  USING (public.has_org_permission(organization_id, 'finance.manage'));
