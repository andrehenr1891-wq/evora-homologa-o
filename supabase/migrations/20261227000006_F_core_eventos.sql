-- ============================================================================
-- EVORA — Migration F: Fase 2 (Core de Eventos)
-- ============================================================================
-- Escopo:
--   1. Catálogo de categorias/segmentos de eventos (event_categories)
--   2. Núcleo de eventos multi-tenant (events)
--   3. Locais de evento (event_locations)
--   4. Programação / agenda (event_schedules)
--   5. Tarefas operacionais (event_tasks)
--   6. Documentos de evento (event_documents) + bucket privado event-documents
--   7. RLS estrito por organization_id + has_org_permission('events.*')
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Função auxiliar de updated_at (search_path fixo)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

-- ----------------------------------------------------------------------------
-- 2. Catálogo de categorias/segmentos (event_categories)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.event_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  name text NOT NULL UNIQUE,
  description text,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.event_categories ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.event_categories FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.event_categories TO anon, authenticated;
GRANT ALL ON TABLE public.event_categories TO service_role;

DROP POLICY IF EXISTS "event_categories_public_read" ON public.event_categories;
CREATE POLICY "event_categories_public_read"
  ON public.event_categories
  FOR SELECT TO anon, authenticated
  USING (active = true);

INSERT INTO public.event_categories (slug, name, description) VALUES
  ('corporativo', 'Eventos corporativos', 'Convenções, lançamentos e encontros empresariais'),
  ('congressos-seminarios', 'Congressos e seminários', 'Eventos técnico-científicos, palestras e simpósios'),
  ('feiras-exposicoes', 'Feiras e exposições', 'Feiras de negócios, pavilhões e mostras'),
  ('esportivos', 'Eventos esportivos', 'Competições, torneios e campeonatos'),
  ('corridas-de-rua', 'Corridas de rua', 'Provas de corrida, caminhada e ciclismo com kits e numeração'),
  ('festivais-shows', 'Festivais e shows', 'Apresentações musicais, festivais e entretenimento'),
  ('culturais', 'Eventos culturais', 'Teatro, cinema, artes visuais e manifestações culturais'),
  ('educacionais', 'Eventos educacionais', 'Fóruns acadêmicos, feiras de ensino e formaturas'),
  ('sociais', 'Eventos sociais', 'Celebrações, encontros e recepções'),
  ('religiosos', 'Eventos religiosos', 'Congressos, retiros e encontros comunitários'),
  ('institucionais', 'Eventos institucionais', 'Cerimônias oficiais, posses e fóruns públicos'),
  ('gastronomicos', 'Eventos gastronômicos', 'Festivais gastronômicos, degustações e feiras culinárias'),
  ('workshops-treinamentos', 'Workshops e treinamentos', 'Oficinas práticas, imersões e capacitações'),
  ('beneficentes', 'Eventos beneficentes', 'Ações filantrópicas e arrecadação'),
  ('hibridos-digitais', 'Eventos híbridos e digitais', 'Transmissões ao vivo e experiências presenciais conectadas')
ON CONFLICT (slug) DO NOTHING;

-- ----------------------------------------------------------------------------
-- 3. Eventos (events)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  category_id uuid REFERENCES public.event_categories(id) ON DELETE SET NULL,
  title text NOT NULL CHECK (char_length(btrim(title)) BETWEEN 2 AND 160),
  slug text NOT NULL CHECK (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$' AND char_length(slug) BETWEEN 2 AND 160),
  description text,
  status text NOT NULL DEFAULT 'draft' CHECK (
    status IN (
      'draft',
      'planning',
      'pending_approval',
      'published',
      'in_progress',
      'completed',
      'cancelled',
      'postponed'
    )
  ),
  visibility text NOT NULL DEFAULT 'private' CHECK (
    visibility IN ('private', 'unlisted', 'public')
  ),
  timezone text NOT NULL DEFAULT 'America/Sao_Paulo',
  starts_at timestamptz,
  ends_at timestamptz,
  capacity integer CHECK (capacity IS NULL OR capacity > 0),
  created_by uuid NOT NULL REFERENCES public.profiles(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT events_org_slug_unique UNIQUE (organization_id, slug),
  CONSTRAINT events_dates_valid CHECK (ends_at IS NULL OR starts_at IS NULL OR ends_at >= starts_at)
);

CREATE INDEX IF NOT EXISTS events_org_status_idx
  ON public.events (organization_id, status, starts_at);

ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.events FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.events TO authenticated;
GRANT ALL ON TABLE public.events TO service_role;

DROP TRIGGER IF EXISTS trg_events_updated_at ON public.events;
CREATE TRIGGER trg_events_updated_at
  BEFORE UPDATE ON public.events
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

DROP POLICY IF EXISTS "events_select_org" ON public.events;
CREATE POLICY "events_select_org"
  ON public.events
  FOR SELECT TO authenticated
  USING (public.has_org_permission(organization_id, 'events.view'));

DROP POLICY IF EXISTS "events_insert_org" ON public.events;
CREATE POLICY "events_insert_org"
  ON public.events
  FOR INSERT TO authenticated
  WITH CHECK (
    created_by = auth.uid()
    AND public.has_org_permission(organization_id, 'events.create')
  );

DROP POLICY IF EXISTS "events_update_org" ON public.events;
CREATE POLICY "events_update_org"
  ON public.events
  FOR UPDATE TO authenticated
  USING (public.has_org_permission(organization_id, 'events.update'))
  WITH CHECK (
    public.has_org_permission(organization_id, 'events.update')
    AND (
      status <> 'published'
      OR public.has_org_permission(organization_id, 'events.publish')
    )
  );

DROP POLICY IF EXISTS "events_delete_org" ON public.events;
CREATE POLICY "events_delete_org"
  ON public.events
  FOR DELETE TO authenticated
  USING (public.has_org_permission(organization_id, 'events.delete'));

-- ----------------------------------------------------------------------------
-- 4. Locais de evento (event_locations)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.event_locations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 2 AND 160),
  address_line text,
  city text,
  state text,
  postal_code text,
  country text NOT NULL DEFAULT 'BR',
  is_online boolean NOT NULL DEFAULT false,
  online_url text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS event_locations_event_idx
  ON public.event_locations (event_id);

ALTER TABLE public.event_locations ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.event_locations FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.event_locations TO authenticated;
GRANT ALL ON TABLE public.event_locations TO service_role;

DROP TRIGGER IF EXISTS trg_event_locations_updated_at ON public.event_locations;
CREATE TRIGGER trg_event_locations_updated_at
  BEFORE UPDATE ON public.event_locations
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

DROP POLICY IF EXISTS "event_locations_select_org" ON public.event_locations;
CREATE POLICY "event_locations_select_org"
  ON public.event_locations
  FOR SELECT TO authenticated
  USING (public.has_org_permission(organization_id, 'events.view'));

DROP POLICY IF EXISTS "event_locations_insert_org" ON public.event_locations;
CREATE POLICY "event_locations_insert_org"
  ON public.event_locations
  FOR INSERT TO authenticated
  WITH CHECK (
    public.has_org_permission(organization_id, 'events.update')
    AND EXISTS (
      SELECT 1 FROM public.events e
      WHERE e.id = event_id AND e.organization_id = event_locations.organization_id
    )
  );

DROP POLICY IF EXISTS "event_locations_update_org" ON public.event_locations;
CREATE POLICY "event_locations_update_org"
  ON public.event_locations
  FOR UPDATE TO authenticated
  USING (public.has_org_permission(organization_id, 'events.update'))
  WITH CHECK (public.has_org_permission(organization_id, 'events.update'));

DROP POLICY IF EXISTS "event_locations_delete_org" ON public.event_locations;
CREATE POLICY "event_locations_delete_org"
  ON public.event_locations
  FOR DELETE TO authenticated
  USING (public.has_org_permission(organization_id, 'events.update'));

-- ----------------------------------------------------------------------------
-- 5. Programação / agenda (event_schedules)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.event_schedules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  title text NOT NULL CHECK (char_length(btrim(title)) BETWEEN 2 AND 160),
  description text,
  starts_at timestamptz NOT NULL,
  ends_at timestamptz,
  location_name text,
  speaker_or_owner text,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT event_schedules_dates_valid CHECK (ends_at IS NULL OR ends_at >= starts_at)
);

CREATE INDEX IF NOT EXISTS event_schedules_event_idx
  ON public.event_schedules (event_id, starts_at, sort_order);

ALTER TABLE public.event_schedules ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.event_schedules FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.event_schedules TO authenticated;
GRANT ALL ON TABLE public.event_schedules TO service_role;

DROP TRIGGER IF EXISTS trg_event_schedules_updated_at ON public.event_schedules;
CREATE TRIGGER trg_event_schedules_updated_at
  BEFORE UPDATE ON public.event_schedules
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

DROP POLICY IF EXISTS "event_schedules_select_org" ON public.event_schedules;
CREATE POLICY "event_schedules_select_org"
  ON public.event_schedules
  FOR SELECT TO authenticated
  USING (public.has_org_permission(organization_id, 'events.view'));

DROP POLICY IF EXISTS "event_schedules_insert_org" ON public.event_schedules;
CREATE POLICY "event_schedules_insert_org"
  ON public.event_schedules
  FOR INSERT TO authenticated
  WITH CHECK (
    public.has_org_permission(organization_id, 'events.update')
    AND EXISTS (
      SELECT 1 FROM public.events e
      WHERE e.id = event_id AND e.organization_id = event_schedules.organization_id
    )
  );

DROP POLICY IF EXISTS "event_schedules_update_org" ON public.event_schedules;
CREATE POLICY "event_schedules_update_org"
  ON public.event_schedules
  FOR UPDATE TO authenticated
  USING (public.has_org_permission(organization_id, 'events.update'))
  WITH CHECK (public.has_org_permission(organization_id, 'events.update'));

DROP POLICY IF EXISTS "event_schedules_delete_org" ON public.event_schedules;
CREATE POLICY "event_schedules_delete_org"
  ON public.event_schedules
  FOR DELETE TO authenticated
  USING (public.has_org_permission(organization_id, 'events.update'));

-- ----------------------------------------------------------------------------
-- 6. Tarefas operacionais (event_tasks)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.event_tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  title text NOT NULL CHECK (char_length(btrim(title)) BETWEEN 2 AND 160),
  description text,
  status text NOT NULL DEFAULT 'todo' CHECK (
    status IN ('todo', 'in_progress', 'blocked', 'done', 'cancelled')
  ),
  priority text NOT NULL DEFAULT 'medium' CHECK (
    priority IN ('low', 'medium', 'high', 'urgent')
  ),
  due_at timestamptz,
  assigned_to uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_by uuid NOT NULL REFERENCES public.profiles(id),
  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS event_tasks_event_status_idx
  ON public.event_tasks (event_id, status, due_at);

ALTER TABLE public.event_tasks ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.event_tasks FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.event_tasks TO authenticated;
GRANT ALL ON TABLE public.event_tasks TO service_role;

DROP TRIGGER IF EXISTS trg_event_tasks_updated_at ON public.event_tasks;
CREATE TRIGGER trg_event_tasks_updated_at
  BEFORE UPDATE ON public.event_tasks
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

DROP POLICY IF EXISTS "event_tasks_select_org" ON public.event_tasks;
CREATE POLICY "event_tasks_select_org"
  ON public.event_tasks
  FOR SELECT TO authenticated
  USING (public.has_org_permission(organization_id, 'events.view'));

DROP POLICY IF EXISTS "event_tasks_insert_org" ON public.event_tasks;
CREATE POLICY "event_tasks_insert_org"
  ON public.event_tasks
  FOR INSERT TO authenticated
  WITH CHECK (
    created_by = auth.uid()
    AND public.has_org_permission(organization_id, 'events.update')
    AND EXISTS (
      SELECT 1 FROM public.events e
      WHERE e.id = event_id AND e.organization_id = event_tasks.organization_id
    )
  );

DROP POLICY IF EXISTS "event_tasks_update_org" ON public.event_tasks;
CREATE POLICY "event_tasks_update_org"
  ON public.event_tasks
  FOR UPDATE TO authenticated
  USING (public.has_org_permission(organization_id, 'events.update'))
  WITH CHECK (public.has_org_permission(organization_id, 'events.update'));

DROP POLICY IF EXISTS "event_tasks_delete_org" ON public.event_tasks;
CREATE POLICY "event_tasks_delete_org"
  ON public.event_tasks
  FOR DELETE TO authenticated
  USING (public.has_org_permission(organization_id, 'events.update'));

-- ----------------------------------------------------------------------------
-- 7. Documentos de evento (event_documents) + Bucket privado
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.event_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  title text NOT NULL CHECK (char_length(btrim(title)) BETWEEN 2 AND 160),
  category text NOT NULL DEFAULT 'other' CHECK (
    category IN ('contract', 'budget', 'permit', 'invoice', 'media', 'floorplan', 'production', 'other')
  ),
  storage_path text NOT NULL UNIQUE,
  mime_type text,
  size_bytes bigint CHECK (size_bytes IS NULL OR size_bytes >= 0),
  uploaded_by uuid NOT NULL REFERENCES public.profiles(id),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS event_documents_event_idx
  ON public.event_documents (event_id, created_at DESC);

ALTER TABLE public.event_documents ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.event_documents FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, DELETE ON TABLE public.event_documents TO authenticated;
GRANT ALL ON TABLE public.event_documents TO service_role;

DROP POLICY IF EXISTS "event_documents_select_org" ON public.event_documents;
CREATE POLICY "event_documents_select_org"
  ON public.event_documents
  FOR SELECT TO authenticated
  USING (public.has_org_permission(organization_id, 'events.view'));

DROP POLICY IF EXISTS "event_documents_insert_org" ON public.event_documents;
CREATE POLICY "event_documents_insert_org"
  ON public.event_documents
  FOR INSERT TO authenticated
  WITH CHECK (
    uploaded_by = auth.uid()
    AND public.has_org_permission(organization_id, 'events.update')
    AND EXISTS (
      SELECT 1 FROM public.events e
      WHERE e.id = event_id AND e.organization_id = event_documents.organization_id
    )
  );

DROP POLICY IF EXISTS "event_documents_delete_org" ON public.event_documents;
CREATE POLICY "event_documents_delete_org"
  ON public.event_documents
  FOR DELETE TO authenticated
  USING (public.has_org_permission(organization_id, 'events.update'));

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'event-documents',
  'event-documents',
  false,
  20971520,
  ARRAY['application/pdf', 'image/png', 'image/jpeg', 'image/webp', 'text/plain', 'text/csv']
)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "event_documents_storage_select" ON storage.objects;
CREATE POLICY "event_documents_storage_select"
  ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'event-documents'
    AND (storage.foldername(name))[1] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    AND public.has_org_permission((storage.foldername(name))[1]::uuid, 'events.view')
  );

DROP POLICY IF EXISTS "event_documents_storage_insert" ON storage.objects;
CREATE POLICY "event_documents_storage_insert"
  ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'event-documents'
    AND (storage.foldername(name))[1] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    AND public.has_org_permission((storage.foldername(name))[1]::uuid, 'events.update')
  );

DROP POLICY IF EXISTS "event_documents_storage_delete" ON storage.objects;
CREATE POLICY "event_documents_storage_delete"
  ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'event-documents'
    AND (storage.foldername(name))[1] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    AND public.has_org_permission((storage.foldername(name))[1]::uuid, 'events.update')
  );
