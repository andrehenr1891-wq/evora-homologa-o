-- ============================================================================
-- EVORA — Migration W: Grants públicos da vitrine/EVORATICKETS & Bucket event-media
-- ============================================================================

-- 1. Garantir GRANT SELECT para anon e authenticated nas tabelas já protegidas por RLS público
GRANT SELECT ON TABLE public.events TO anon, authenticated;
GRANT SELECT ON TABLE public.event_categories TO anon, authenticated;
GRANT SELECT ON TABLE public.event_locations TO anon, authenticated;
GRANT SELECT ON TABLE public.event_schedules TO anon, authenticated;
GRANT SELECT ON TABLE public.ticket_types TO anon, authenticated;
GRANT SELECT ON TABLE public.photo_galleries TO anon, authenticated;
GRANT SELECT ON TABLE public.photo_assets TO anon, authenticated;

-- 2. Bucket público controlado para banners e imagens de eventos
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'event-media',
  'event-media',
  true,
  10485760,
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/svg+xml']
)
ON CONFLICT (id) DO UPDATE
SET public = true,
    file_size_limit = 10485760,
    allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/svg+xml'];

DROP POLICY IF EXISTS "event_media_public_read" ON storage.objects;
CREATE POLICY "event_media_public_read"
  ON storage.objects
  FOR SELECT TO anon, authenticated
  USING (bucket_id = 'event-media');

DROP POLICY IF EXISTS "event_media_org_upload" ON storage.objects;
CREATE POLICY "event_media_org_upload"
  ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'event-media'
    AND (storage.foldername(name))[1] IS NOT NULL
    AND (
      public.has_org_permission(((storage.foldername(name))[1])::uuid, 'events.create')
      OR public.has_org_permission(((storage.foldername(name))[1])::uuid, 'events.update')
      OR public.is_platform_admin()
    )
  );

DROP POLICY IF EXISTS "event_media_org_delete" ON storage.objects;
CREATE POLICY "event_media_org_delete"
  ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'event-media'
    AND (storage.foldername(name))[1] IS NOT NULL
    AND (
      public.has_org_permission(((storage.foldername(name))[1])::uuid, 'events.update')
      OR public.is_platform_admin()
    )
  );
