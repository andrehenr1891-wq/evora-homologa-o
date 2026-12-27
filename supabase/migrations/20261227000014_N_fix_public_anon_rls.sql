-- ============================================================================
-- EVORA — Migration N: Separar políticas SELECT anon vs authenticated
-- ============================================================================
-- Evita que anon avalie is_platform_admin() em plans e service_catalog.

DROP POLICY IF EXISTS "plans_select_public_or_admin" ON public.plans;
DROP POLICY IF EXISTS "plans_select_anon" ON public.plans;
CREATE POLICY "plans_select_anon"
  ON public.plans
  FOR SELECT TO anon
  USING (active = true);

DROP POLICY IF EXISTS "plans_select_authenticated" ON public.plans;
CREATE POLICY "plans_select_authenticated"
  ON public.plans
  FOR SELECT TO authenticated
  USING (active = true OR public.is_platform_admin());

DROP POLICY IF EXISTS "service_catalog_public_read" ON public.service_catalog;
DROP POLICY IF EXISTS "service_catalog_select_anon" ON public.service_catalog;
CREATE POLICY "service_catalog_select_anon"
  ON public.service_catalog
  FOR SELECT TO anon
  USING (active = true);

DROP POLICY IF EXISTS "service_catalog_select_authenticated" ON public.service_catalog;
CREATE POLICY "service_catalog_select_authenticated"
  ON public.service_catalog
  FOR SELECT TO authenticated
  USING (active = true OR public.is_platform_admin());
