-- ============================================================================
-- EVORA — Migration Z: Correção de exclusão de logins com vínculo organizacional
-- ============================================================================

CREATE OR REPLACE FUNCTION public.admin_delete_user_account(p_target_user_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_actor uuid := auth.uid();
BEGIN
  IF v_actor IS NULL OR NOT public.is_platform_admin() THEN
    RAISE EXCEPTION 'Acesso negado: somente Administrador da Plataforma.';
  END IF;

  IF p_target_user_id IS NULL OR p_target_user_id = v_actor THEN
    RAISE EXCEPTION 'Não é permitido excluir o próprio usuário administrador ativo.';
  END IF;

  -- Remove vínculos organizacionais e administrativos antes da exclusão física
  DELETE FROM public.member_roles
  WHERE member_id IN (
    SELECT id FROM public.organization_members WHERE user_id = p_target_user_id
  );
  DELETE FROM public.user_roles WHERE user_id = p_target_user_id;
  DELETE FROM public.organization_members WHERE user_id = p_target_user_id;
  DELETE FROM public.platform_admins WHERE user_id = p_target_user_id;
  DELETE FROM public.profiles WHERE id = p_target_user_id;

  DELETE FROM auth.users WHERE id = p_target_user_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Usuário não encontrado.';
  END IF;

  RETURN jsonb_build_object('deleted', true, 'user_id', p_target_user_id);
END;
$$;
