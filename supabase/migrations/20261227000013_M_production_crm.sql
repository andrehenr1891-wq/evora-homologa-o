-- ============================================================================
-- EVORA — Migration M: Fase 7 (EVORA Production e CRM Comercial)
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Catálogo de serviços profissionais (service_catalog)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.service_catalog (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  name text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 2 AND 160),
  category text NOT NULL CHECK (char_length(btrim(category)) BETWEEN 2 AND 80),
  description text NOT NULL CHECK (char_length(btrim(description)) BETWEEN 5 AND 2000),
  base_price_cents bigint CHECK (base_price_cents IS NULL OR base_price_cents >= 0),
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.service_catalog ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.service_catalog FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.service_catalog TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON TABLE public.service_catalog TO authenticated;
GRANT ALL ON TABLE public.service_catalog TO service_role;

DROP TRIGGER IF EXISTS trg_service_catalog_updated_at ON public.service_catalog;
CREATE TRIGGER trg_service_catalog_updated_at
  BEFORE UPDATE ON public.service_catalog
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

DROP POLICY IF EXISTS "service_catalog_public_read" ON public.service_catalog;
CREATE POLICY "service_catalog_public_read"
  ON public.service_catalog
  FOR SELECT TO anon, authenticated
  USING (active = true OR public.is_platform_admin());

DROP POLICY IF EXISTS "service_catalog_admin_manage" ON public.service_catalog;
CREATE POLICY "service_catalog_admin_manage"
  ON public.service_catalog
  FOR ALL TO authenticated
  USING (public.has_platform_permission('platform.commercial.manage'))
  WITH CHECK (public.has_platform_permission('platform.commercial.manage'));

INSERT INTO public.service_catalog (slug, name, category, description, base_price_cents) VALUES
  ('assessoria-imprensa', 'Assessoria de Imprensa e PR', 'Comunicação', 'Relacionamento com mídia, releases, credenciamento de imprensa e cobertura jornalística.', NULL),
  ('planejamento-estrategico', 'Planejamento Estratégico de Eventos', 'Consultoria', 'Desenho de formato, viabilidade financeira, cronograma macro e governança.', NULL),
  ('producao-executiva', 'Produção Executiva 360°', 'Produção', 'Direção de produção, coordenação de fornecedores, montagem e operação no local.', NULL),
  ('cobertura-fotografica', 'Cobertura Fotográfica Profissional', 'Audiovisual', 'Equipe de fotógrafos credenciados com entrega organizada por galerias.', 250000),
  ('cobertura-audiovisual', 'Captação e Pós-Produção Audiovisual', 'Audiovisual', 'Filmagem multicâmera, aftermovie e transmissões ao vivo.', 450000),
  ('marketing-divulgacao', 'Marketing e Divulgação de Eventos', 'Marketing', 'Estratégia de aquisição, campanhas digitais e posicionamento.', NULL),
  ('apoio-operacional', 'Equipe de Apoio e Coordenação', 'Operação', 'Recepção, controle de acesso, staff treinado e coordenação de palco.', NULL)
ON CONFLICT (slug) DO NOTHING;

-- ----------------------------------------------------------------------------
-- 2. Atividades e Propostas do CRM (crm_activities, crm_proposals)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.crm_activities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id uuid NOT NULL REFERENCES public.crm_leads(id) ON DELETE CASCADE,
  activity_type text NOT NULL CHECK (activity_type IN ('call', 'meeting', 'email', 'note')),
  summary text NOT NULL CHECK (char_length(btrim(summary)) BETWEEN 2 AND 2000),
  scheduled_at timestamptz,
  completed_at timestamptz,
  created_by uuid NOT NULL REFERENCES public.profiles(id),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS crm_activities_lead_idx
  ON public.crm_activities (lead_id, created_at DESC);

ALTER TABLE public.crm_activities ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.crm_activities FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.crm_activities TO authenticated;
GRANT ALL ON TABLE public.crm_activities TO service_role;

DROP POLICY IF EXISTS "crm_activities_select" ON public.crm_activities;
CREATE POLICY "crm_activities_select"
  ON public.crm_activities
  FOR SELECT TO authenticated
  USING (public.has_platform_permission('crm.leads.view'));

DROP POLICY IF EXISTS "crm_activities_manage" ON public.crm_activities;
CREATE POLICY "crm_activities_manage"
  ON public.crm_activities
  FOR ALL TO authenticated
  USING (public.has_platform_permission('crm.leads.manage'))
  WITH CHECK (
    created_by = auth.uid()
    AND public.has_platform_permission('crm.leads.manage')
  );

CREATE TABLE IF NOT EXISTS public.crm_proposals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id uuid NOT NULL REFERENCES public.crm_leads(id) ON DELETE CASCADE,
  title text NOT NULL CHECK (char_length(btrim(title)) BETWEEN 2 AND 160),
  amount_cents bigint NOT NULL CHECK (amount_cents >= 0),
  status text NOT NULL DEFAULT 'draft' CHECK (
    status IN ('draft', 'sent', 'negotiating', 'accepted', 'rejected')
  ),
  valid_until date,
  notes text,
  created_by uuid NOT NULL REFERENCES public.profiles(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS crm_proposals_lead_idx
  ON public.crm_proposals (lead_id, created_at DESC);

ALTER TABLE public.crm_proposals ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.crm_proposals FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.crm_proposals TO authenticated;
GRANT ALL ON TABLE public.crm_proposals TO service_role;

DROP TRIGGER IF EXISTS trg_crm_proposals_updated_at ON public.crm_proposals;
CREATE TRIGGER trg_crm_proposals_updated_at
  BEFORE UPDATE ON public.crm_proposals
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

DROP POLICY IF EXISTS "crm_proposals_select" ON public.crm_proposals;
CREATE POLICY "crm_proposals_select"
  ON public.crm_proposals
  FOR SELECT TO authenticated
  USING (public.has_platform_permission('crm.leads.view'));

DROP POLICY IF EXISTS "crm_proposals_manage" ON public.crm_proposals;
CREATE POLICY "crm_proposals_manage"
  ON public.crm_proposals
  FOR ALL TO authenticated
  USING (public.has_platform_permission('crm.leads.manage'))
  WITH CHECK (
    created_by = auth.uid()
    AND public.has_platform_permission('crm.leads.manage')
  );

-- ----------------------------------------------------------------------------
-- 3. Solicitações de Produção e Projetos Executivos (service_requests, production_projects)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.service_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  service_id uuid REFERENCES public.service_catalog(id) ON DELETE SET NULL,
  event_id uuid REFERENCES public.events(id) ON DELETE SET NULL,
  title text NOT NULL CHECK (char_length(btrim(title)) BETWEEN 2 AND 160),
  brief text NOT NULL CHECK (char_length(btrim(brief)) BETWEEN 5 AND 4000),
  status text NOT NULL DEFAULT 'new' CHECK (
    status IN (
      'new',
      'qualified',
      'meeting_scheduled',
      'proposal_sent',
      'negotiating',
      'contracted',
      'lost',
      'completed'
    )
  ),
  assigned_to uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_by uuid NOT NULL REFERENCES public.profiles(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS service_requests_org_status_idx
  ON public.service_requests (organization_id, status, created_at DESC);

ALTER TABLE public.service_requests ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.service_requests FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.service_requests TO authenticated;
GRANT ALL ON TABLE public.service_requests TO service_role;

DROP TRIGGER IF EXISTS trg_service_requests_updated_at ON public.service_requests;
CREATE TRIGGER trg_service_requests_updated_at
  BEFORE UPDATE ON public.service_requests
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

DROP POLICY IF EXISTS "service_requests_select" ON public.service_requests;
CREATE POLICY "service_requests_select"
  ON public.service_requests
  FOR SELECT TO authenticated
  USING (
    public.has_org_permission(organization_id, 'production.view')
    OR public.has_platform_permission('crm.leads.view')
  );

DROP POLICY IF EXISTS "service_requests_insert" ON public.service_requests;
CREATE POLICY "service_requests_insert"
  ON public.service_requests
  FOR INSERT TO authenticated
  WITH CHECK (
    created_by = auth.uid()
    AND public.has_org_permission(organization_id, 'production.manage')
    AND (
      event_id IS NULL OR EXISTS (
        SELECT 1 FROM public.events e
        WHERE e.id = event_id AND e.organization_id = service_requests.organization_id
      )
    )
  );

DROP POLICY IF EXISTS "service_requests_update" ON public.service_requests;
CREATE POLICY "service_requests_update"
  ON public.service_requests
  FOR UPDATE TO authenticated
  USING (
    public.has_org_permission(organization_id, 'production.manage')
    OR public.has_platform_permission('crm.leads.manage')
  )
  WITH CHECK (
    public.has_org_permission(organization_id, 'production.manage')
    OR public.has_platform_permission('crm.leads.manage')
  );

CREATE TABLE IF NOT EXISTS public.production_projects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  event_id uuid REFERENCES public.events(id) ON DELETE SET NULL,
  request_id uuid REFERENCES public.service_requests(id) ON DELETE SET NULL,
  title text NOT NULL CHECK (char_length(btrim(title)) BETWEEN 2 AND 160),
  scope_summary text,
  status text NOT NULL DEFAULT 'kickoff' CHECK (
    status IN ('kickoff', 'in_production', 'delivered', 'closed')
  ),
  lead_producer_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_by uuid NOT NULL REFERENCES public.profiles(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS production_projects_org_idx
  ON public.production_projects (organization_id, status);

ALTER TABLE public.production_projects ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.production_projects FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.production_projects TO authenticated;
GRANT ALL ON TABLE public.production_projects TO service_role;

DROP TRIGGER IF EXISTS trg_production_projects_updated_at ON public.production_projects;
CREATE TRIGGER trg_production_projects_updated_at
  BEFORE UPDATE ON public.production_projects
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

DROP POLICY IF EXISTS "production_projects_select" ON public.production_projects;
CREATE POLICY "production_projects_select"
  ON public.production_projects
  FOR SELECT TO authenticated
  USING (
    public.has_org_permission(organization_id, 'production.view')
    OR public.has_platform_permission('crm.leads.view')
  );

DROP POLICY IF EXISTS "production_projects_manage" ON public.production_projects;
CREATE POLICY "production_projects_manage"
  ON public.production_projects
  FOR ALL TO authenticated
  USING (
    public.has_org_permission(organization_id, 'production.manage')
    OR public.has_platform_permission('crm.leads.manage')
  )
  WITH CHECK (
    public.has_org_permission(organization_id, 'production.manage')
    OR public.has_platform_permission('crm.leads.manage')
  );
