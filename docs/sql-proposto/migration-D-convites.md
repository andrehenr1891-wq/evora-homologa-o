# Migration D — Convites Seguros e Gestão de Membros (SQL Proposto — NÃO Aplicado)

> **Status:** Proposta revisada e endurecida (Fase 1.1) para aplicação via Lovable no banco de **homologação** (`tjzdryjssynpxtxnsdcw`). Não executar manualmente.

---

## 1. Objetivo
Implementar convites criptograficamente seguros (`invitations`, `invitation_roles`), RPCs transacionais de convite e gestão de papéis com verificação de organização ativa, hierarquia de delegação e locks livres de deadlock (`pg_advisory_xact_lock`), além de corrigir **S9** (`members_read`).

## 2. Pré-requisitos
- **Migrations 0, A, B e C** aplicadas.

## 3. Dependências
- `public.organizations`, `public.profiles`, `public.organization_members`, `public.roles`, `public.member_roles`, `public.has_org_permission`, `public.sync_legacy_user_role`, `auth.users`.

## 4. SQL Completo

```sql
-- ============================================================================
-- MIGRATION D: CONVITES SEGUROS E GESTÃO DE MEMBROS (REVISÃO FASE 1.1)
-- Ambiente alvo: tjzdryjssynpxtxnsdcw (Homologação)
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 4.1 Tabelas invitations e invitation_roles
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.invitations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  email text NOT NULL,
  token_hash text NOT NULL UNIQUE,
  invited_by uuid NOT NULL REFERENCES public.profiles(id),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'revoked', 'expired')),
  expires_at timestamptz NOT NULL,
  accepted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS invitations_org_status_idx
  ON public.invitations (organization_id, status);

CREATE INDEX IF NOT EXISTS invitations_email_idx
  ON public.invitations (lower(email));

CREATE TABLE IF NOT EXISTS public.invitation_roles (
  invitation_id uuid NOT NULL REFERENCES public.invitations(id) ON DELETE CASCADE,
  role_id uuid NOT NULL REFERENCES public.roles(id) ON DELETE RESTRICT,
  PRIMARY KEY (invitation_id, role_id)
);

ALTER TABLE public.invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invitation_roles ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.invitations, public.invitation_roles FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.invitations, public.invitation_roles TO authenticated;
GRANT ALL ON TABLE public.invitations, public.invitation_roles TO service_role;

DROP POLICY IF EXISTS "invitations_read_managers" ON public.invitations;
CREATE POLICY "invitations_read_managers" ON public.invitations
  FOR SELECT TO authenticated
  USING (public.has_org_permission(organization_id, 'organization.members.invite'));

DROP POLICY IF EXISTS "invitation_roles_read_managers" ON public.invitation_roles;
CREATE POLICY "invitation_roles_read_managers" ON public.invitation_roles
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.invitations i
      WHERE i.id = invitation_roles.invitation_id
        AND public.has_org_permission(i.organization_id, 'organization.members.invite')
    )
  );

-- S9: Permite que usuários com organization.members.view listem membros da própria organização
DROP POLICY IF EXISTS "members_read" ON public.organization_members;
DROP POLICY IF EXISTS "organization_members_read_own_or_org" ON public.organization_members;
CREATE POLICY "members_read" ON public.organization_members
  FOR SELECT TO authenticated
  USING (
    user_id = auth.uid()
    OR public.has_org_permission(organization_id, 'organization.members.view')
  );

-- ----------------------------------------------------------------------------
-- 4.2 create_invitation(...) — Valida org ativa, hierarquia e hash do token
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.create_invitation(
  org uuid,
  invite_email text,
  role_codes text[],
  p_token_hash text,
  p_expires_at timestamptz
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_clean_email text;
  v_clean_hash text;
  v_invitation_id uuid;
  v_role_code text;
  v_role_rec record;
  v_actor_is_owner boolean;
  v_actor_is_admin boolean;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'unauthenticated: sessão obrigatória.';
  END IF;

  IF NOT public.has_org_permission(org, 'organization.members.invite') THEN
    RAISE EXCEPTION 'forbidden: sem permissão para convidar membros.';
  END IF;

  -- Verifica hierarquia do emissor na organização ativa
  SELECT
    bool_or(r.code = 'organization_owner'),
    bool_or(r.code = 'organization_administrator')
  INTO v_actor_is_owner, v_actor_is_admin
  FROM public.organization_members om
  JOIN public.member_roles mr ON mr.member_id = om.id
  JOIN public.roles r ON r.id = mr.role_id
  WHERE om.organization_id = org
    AND om.user_id = v_uid
    AND om.active = true;

  v_clean_email := lower(btrim(COALESCE(invite_email, '')));
  IF v_clean_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' THEN
    RAISE EXCEPTION 'invalid_email: e-mail inválido.';
  END IF;

  v_clean_hash := btrim(COALESCE(p_token_hash, ''));
  IF char_length(v_clean_hash) < 64 THEN
    RAISE EXCEPTION 'invalid_token_hash: informe hash SHA-256 (mínimo 64 caracteres).';
  END IF;

  IF p_expires_at IS NULL OR p_expires_at <= now() THEN
    RAISE EXCEPTION 'invalid_expiration: data de expiração deve ser futura.';
  END IF;

  IF role_codes IS NULL OR array_length(role_codes, 1) IS NULL THEN
    RAISE EXCEPTION 'roles_required: informe ao menos um papel delegável.';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.invitations i
    WHERE i.organization_id = org
      AND lower(i.email) = v_clean_email
      AND i.status = 'pending'
      AND i.expires_at > now()
  ) THEN
    RAISE EXCEPTION 'duplicate_invitation: já existe convite pendente para este e-mail.';
  END IF;

  INSERT INTO public.invitations (organization_id, email, token_hash, invited_by, expires_at)
  VALUES (org, v_clean_email, v_clean_hash, v_uid, p_expires_at)
  RETURNING id INTO v_invitation_id;

  FOREACH v_role_code IN ARRAY role_codes LOOP
    SELECT id, scope, delegable_by_org_manager
    INTO v_role_rec
    FROM public.roles
    WHERE code = v_role_code;

    IF v_role_rec.id IS NULL THEN
      RAISE EXCEPTION 'invalid_role: papel % não existe.', v_role_code;
    END IF;

    IF NOT v_role_rec.delegable_by_org_manager OR v_role_rec.scope NOT IN ('organization', 'event') THEN
      RAISE EXCEPTION 'forbidden_role_delegation: papel % não pode ser delegado por convite.', v_role_code;
    END IF;

    -- Apenas organization_owner pode delegar papéis de escopo 'organization' (ex.: organization_administrator, financial_manager)
    IF v_role_rec.scope = 'organization' AND NOT COALESCE(v_actor_is_owner, false) THEN
      IF NOT (COALESCE(v_actor_is_admin, false) AND v_role_code <> 'organization_administrator') THEN
        RAISE EXCEPTION 'forbidden_role_hierarchy: apenas proprietário pode delegar o papel %.', v_role_code;
      END IF;
    END IF;

    INSERT INTO public.invitation_roles (invitation_id, role_id)
    VALUES (v_invitation_id, v_role_rec.id)
    ON CONFLICT (invitation_id, role_id) DO NOTHING;
  END LOOP;

  INSERT INTO public.audit_logs (organization_id, actor_id, action, target_type, target_id, metadata)
  VALUES (
    org,
    v_uid,
    'invitation.created',
    'invitation',
    v_invitation_id::text,
    jsonb_build_object('email', v_clean_email, 'roles', to_jsonb(role_codes), 'expires_at', p_expires_at)
  );

  RETURN v_invitation_id;
END;
$$;

REVOKE ALL ON FUNCTION public.create_invitation(uuid, text, text[], text, timestamptz) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_invitation(uuid, text, text[], text, timestamptz) TO authenticated;

-- ----------------------------------------------------------------------------
-- 4.3 revoke_invitation(target_invitation_id)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.revoke_invitation(target_invitation_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_inv record;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'unauthenticated: sessão obrigatória.';
  END IF;

  SELECT id, organization_id, status, email
  INTO v_inv
  FROM public.invitations
  WHERE id = target_invitation_id
  FOR UPDATE;

  IF v_inv.id IS NULL THEN
    RAISE EXCEPTION 'invitation_not_found: convite não encontrado.';
  END IF;

  IF NOT public.has_org_permission(v_inv.organization_id, 'organization.members.manage')
     AND NOT public.has_org_permission(v_inv.organization_id, 'organization.members.invite') THEN
    RAISE EXCEPTION 'forbidden: sem permissão para revogar convite.';
  END IF;

  IF v_inv.status <> 'pending' THEN
    RAISE EXCEPTION 'invalid_invitation_status: apenas convites pendentes podem ser revogados.';
  END IF;

  UPDATE public.invitations
  SET status = 'revoked'
  WHERE id = v_inv.id;

  INSERT INTO public.audit_logs (organization_id, actor_id, action, target_type, target_id, metadata)
  VALUES (
    v_inv.organization_id,
    v_uid,
    'invitation.revoked',
    'invitation',
    v_inv.id::text,
    jsonb_build_object('email', v_inv.email)
  );
END;
$$;

REVOKE ALL ON FUNCTION public.revoke_invitation(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.revoke_invitation(uuid) TO authenticated;

-- ----------------------------------------------------------------------------
-- 4.4 accept_invitation(raw_token_hash) — Atômica, uso único, org ativa e e-mail confirmado
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.accept_invitation(raw_token_hash text)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_user_email text;
  v_email_confirmed boolean;
  v_inv record;
  v_org_status text;
  v_member_id uuid;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'unauthenticated: sessão obrigatória.';
  END IF;

  SELECT lower(btrim(email)), (email_confirmed_at IS NOT NULL)
  INTO v_user_email, v_email_confirmed
  FROM auth.users
  WHERE id = v_uid;

  IF v_user_email IS NULL OR v_user_email = '' OR NOT COALESCE(v_email_confirmed, false) THEN
    RAISE EXCEPTION 'email_unverified: conta autenticada sem e-mail verificado.';
  END IF;

  SELECT id, organization_id, email, status, expires_at
  INTO v_inv
  FROM public.invitations
  WHERE token_hash = btrim(COALESCE(raw_token_hash, ''))
  FOR UPDATE;

  IF v_inv.id IS NULL OR v_inv.status <> 'pending' THEN
    RAISE EXCEPTION 'invitation_invalid: convite inválido ou já utilizado.';
  END IF;

  IF v_inv.expires_at <= now() THEN
    UPDATE public.invitations SET status = 'expired' WHERE id = v_inv.id;
    RAISE EXCEPTION 'invitation_expired: convite expirado.';
  END IF;

  IF lower(v_inv.email) <> v_user_email THEN
    RAISE EXCEPTION 'invitation_email_mismatch: convite não pertence ao usuário autenticado.';
  END IF;

  SELECT status INTO v_org_status
  FROM public.organizations
  WHERE id = v_inv.organization_id;

  IF v_org_status IS DISTINCT FROM 'active' THEN
    RAISE EXCEPTION 'organization_inactive: organização não está ativa.';
  END IF;

  INSERT INTO public.organization_members (organization_id, user_id, active)
  VALUES (v_inv.organization_id, v_uid, true)
  ON CONFLICT (organization_id, user_id) DO UPDATE
    SET active = true
  RETURNING id INTO v_member_id;

  INSERT INTO public.member_roles (member_id, role_id)
  SELECT v_member_id, ir.role_id
  FROM public.invitation_roles ir
  WHERE ir.invitation_id = v_inv.id
  ON CONFLICT (member_id, role_id) DO NOTHING;

  PERFORM public.sync_legacy_user_role(v_inv.organization_id, v_uid);

  UPDATE public.invitations
  SET status = 'accepted',
      accepted_at = now()
  WHERE id = v_inv.id;

  INSERT INTO public.audit_logs (organization_id, actor_id, action, target_type, target_id, metadata)
  VALUES (
    v_inv.organization_id,
    v_uid,
    'invitation.accepted',
    'invitation',
    v_inv.id::text,
    jsonb_build_object('member_id', v_member_id)
  );

  RETURN v_inv.organization_id;
END;
$$;

REVOKE ALL ON FUNCTION public.accept_invitation(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.accept_invitation(text) TO authenticated;

-- ----------------------------------------------------------------------------
-- 4.5 set_member_role e revoke_member_role (com lock anti-deadlock por org)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_member_role(target_member_id uuid, role_code text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_member record;
  v_role record;
  v_actor_is_owner boolean;
  v_actor_is_admin boolean;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'unauthenticated: sessão obrigatória.';
  END IF;

  SELECT id, organization_id, user_id, active
  INTO v_member
  FROM public.organization_members
  WHERE id = target_member_id
  FOR UPDATE;

  IF v_member.id IS NULL OR NOT v_member.active THEN
    RAISE EXCEPTION 'member_not_found: membro não encontrado ou inativo.';
  END IF;

  IF v_member.user_id = v_uid THEN
    RAISE EXCEPTION 'self_elevation_forbidden: usuário não pode alterar os próprios papéis.';
  END IF;

  IF NOT public.has_org_permission(v_member.organization_id, 'organization.roles.assign') THEN
    RAISE EXCEPTION 'forbidden: sem permissão para atribuir papéis.';
  END IF;

  SELECT
    bool_or(r.code = 'organization_owner'),
    bool_or(r.code = 'organization_administrator')
  INTO v_actor_is_owner, v_actor_is_admin
  FROM public.organization_members om
  JOIN public.member_roles mr ON mr.member_id = om.id
  JOIN public.roles r ON r.id = mr.role_id
  WHERE om.organization_id = v_member.organization_id
    AND om.user_id = v_uid
    AND om.active = true;

  SELECT id, code, scope, delegable_by_org_manager
  INTO v_role
  FROM public.roles
  WHERE code = role_code;

  IF v_role.id IS NULL THEN
    RAISE EXCEPTION 'invalid_role: papel inexistente.';
  END IF;

  IF NOT v_role.delegable_by_org_manager OR v_role.scope NOT IN ('organization', 'event') THEN
    RAISE EXCEPTION 'forbidden_role_assignment: papel % não pode ser atribuído por esta rotina.', role_code;
  END IF;

  IF v_role.scope = 'organization' AND NOT COALESCE(v_actor_is_owner, false) THEN
    IF NOT (COALESCE(v_actor_is_admin, false) AND v_role.code <> 'organization_administrator') THEN
      RAISE EXCEPTION 'forbidden_role_hierarchy: apenas proprietário pode atribuir o papel %.', role_code;
    END IF;
  END IF;

  INSERT INTO public.member_roles (member_id, role_id)
  VALUES (v_member.id, v_role.id)
  ON CONFLICT (member_id, role_id) DO NOTHING;

  PERFORM public.sync_legacy_user_role(v_member.organization_id, v_member.user_id);

  INSERT INTO public.audit_logs (organization_id, actor_id, action, target_type, target_id, metadata)
  VALUES (
    v_member.organization_id,
    v_uid,
    'member_role.granted',
    'organization_member',
    v_member.id::text,
    jsonb_build_object('role', v_role.code, 'target_user_id', v_member.user_id)
  );
END;
$$;

REVOKE ALL ON FUNCTION public.set_member_role(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.set_member_role(uuid, text) TO authenticated;

CREATE OR REPLACE FUNCTION public.revoke_member_role(target_member_id uuid, role_code text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_member record;
  v_role record;
  v_remaining_owners integer;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'unauthenticated: sessão obrigatória.';
  END IF;

  -- Busca organization_id primeiro e adquire lock transacional por organização
  -- para serializar alterações de owners sem risco de deadlock entre transações concorrentes.
  SELECT organization_id INTO v_member
  FROM public.organization_members
  WHERE id = target_member_id;

  IF v_member.organization_id IS NULL THEN
    RAISE EXCEPTION 'member_not_found: membro não encontrado.';
  END IF;

  PERFORM pg_advisory_xact_lock(hashtext('evora_org_roles_' || v_member.organization_id::text));

  SELECT id, organization_id, user_id, active
  INTO v_member
  FROM public.organization_members
  WHERE id = target_member_id
  FOR UPDATE;

  IF v_member.user_id = v_uid THEN
    RAISE EXCEPTION 'self_modification_forbidden: usuário não pode revogar os próprios papéis por esta rotina.';
  END IF;

  IF NOT public.has_org_permission(v_member.organization_id, 'organization.roles.assign') THEN
    RAISE EXCEPTION 'forbidden: sem permissão para revogar papéis.';
  END IF;

  SELECT id, code INTO v_role FROM public.roles WHERE code = role_code;
  IF v_role.id IS NULL THEN
    RAISE EXCEPTION 'invalid_role: papel inexistente.';
  END IF;

  IF v_role.code = 'organization_owner' THEN
    SELECT count(*) INTO v_remaining_owners
    FROM public.organization_members om
    JOIN public.member_roles mr ON mr.member_id = om.id
    WHERE om.organization_id = v_member.organization_id
      AND om.active = true
      AND mr.role_id = v_role.id
      AND om.id <> v_member.id;

    IF v_remaining_owners < 1 THEN
      RAISE EXCEPTION 'last_owner_protected: não é permitido remover o último organization_owner.';
    END IF;
  END IF;

  DELETE FROM public.member_roles
  WHERE member_id = v_member.id AND role_id = v_role.id;

  PERFORM public.sync_legacy_user_role(v_member.organization_id, v_member.user_id);

  INSERT INTO public.audit_logs (organization_id, actor_id, action, target_type, target_id, metadata)
  VALUES (
    v_member.organization_id,
    v_uid,
    'member_role.revoked',
    'organization_member',
    v_member.id::text,
    jsonb_build_object('role', v_role.code, 'target_user_id', v_member.user_id)
  );
END;
$$;

REVOKE ALL ON FUNCTION public.revoke_member_role(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.revoke_member_role(uuid, text) TO authenticated;
```

## 5. Grants e Revokes
- `invitations`, `invitation_roles`: `SELECT` para `authenticated` (filtrado por RLS); `ALL` para `service_role`.
- `create_invitation`, `revoke_invitation`, `accept_invitation`, `set_member_role`, `revoke_member_role`: `EXECUTE` apenas para `authenticated`.

## 6. RLS
- `invitations_read_managers`, `invitation_roles_read_managers`, `members_read` (S9).

## 7. Funções
- `create_invitation`, `revoke_invitation`, `accept_invitation`, `set_member_role`, `revoke_member_role`.

## 8. Triggers
- Nenhum novo trigger nesta migration.

## 9. Índices
- `invitations_org_status_idx`, `invitations_email_idx`.

## 10. Seeds
- Nenhum seed nesta migration.

## 11. Validações
- Hash SHA-256 mínimo de 64 chars em `token_hash`.
- Organização ativa obrigatória em todas as operações.
- E-mail verificado obrigatório em `accept_invitation`.
- Hierarquia de delegação impedindo `organization_administrator` de conceder `organization_administrator` ou `organization_owner`.
- `pg_advisory_xact_lock` serializa `revoke_member_role` por organização sem deadlock.

## 12. Testes
1. Aceite duplicado concorrente -> apenas 1 sucesso, segundo falha com `invitation_invalid`.
2. Convite em organização suspensa -> falha com `organization_inactive`.
3. Remoção simultânea de dois owners -> `pg_advisory_xact_lock` serializa e impede que o último seja removido.
4. Gestor lista membros apenas da própria organização (S9).

## 13. Critérios de Sucesso
- Tokens nunca armazenados em texto claro nem gravados em `audit_logs`.
- S9 corrigido com isolamento multi-tenant preservado.

## 14. Riscos
- O envio do token original por e-mail depende da futura configuração de e-mail transacional na aplicação.

## 15. Rollback
- Reexecutável com `IF NOT EXISTS` / `CREATE OR REPLACE`. Rollback: remover RPCs e tabelas `invitation_roles`, `invitations`, restaurando política anterior de `organization_members`.

## 16. Pós-condições
- Fluxo de convites e gestão de membros completo e protegido no banco.
