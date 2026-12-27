-- ============================================================================
-- MIGRATION BASE: SCHEMA INICIAL EXTRAÍDO DO BACKUP OFICIAL (26/12/2026)
-- Origem: f71c4f38-d765-44f0-92ee-0d9d4cec5a2f_261226.backup (PostgreSQL 17.12)
-- Destino futuro: EVORA Homologação (nphsdnpskxagiycbhuep)
-- ============================================================================

CREATE TYPE public.organization_role AS ENUM (
    'owner',
    'administrator',
    'collaborator'
);

CREATE TABLE public.audit_logs (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    organization_id uuid NOT NULL,
    actor_id uuid NOT NULL,
    action text NOT NULL,
    occurred_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE public.organization_members (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    organization_id uuid NOT NULL,
    user_id uuid NOT NULL,
    active boolean DEFAULT true NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE public.organizations (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT organizations_name_check CHECK (((char_length(btrim(name)) >= 2) AND (char_length(btrim(name)) <= 120)))
);

CREATE TABLE public.profiles (
    id uuid NOT NULL,
    display_name text DEFAULT ''::text NOT NULL,
    preferences jsonb DEFAULT '{}'::jsonb NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT profiles_display_name_check CHECK ((char_length(display_name) <= 120)),
    CONSTRAINT profiles_preferences_check CHECK ((jsonb_typeof(preferences) = 'object'::text))
);

CREATE TABLE public.user_roles (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    organization_id uuid NOT NULL,
    user_id uuid NOT NULL,
    role public.organization_role NOT NULL
);

ALTER TABLE ONLY public.audit_logs
    ADD CONSTRAINT audit_logs_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.organization_members
    ADD CONSTRAINT organization_members_organization_id_user_id_key UNIQUE (organization_id, user_id);

ALTER TABLE ONLY public.organization_members
    ADD CONSTRAINT organization_members_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.organizations
    ADD CONSTRAINT organizations_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.profiles
    ADD CONSTRAINT profiles_pkey PRIMARY KEY (id);

ALTER TABLE ONLY public.user_roles
    ADD CONSTRAINT user_roles_organization_id_user_id_role_key UNIQUE (organization_id, user_id, role);

ALTER TABLE ONLY public.user_roles
    ADD CONSTRAINT user_roles_pkey PRIMARY KEY (id);

CREATE INDEX audit_org_time_idx ON public.audit_logs USING btree (organization_id, occurred_at DESC);
CREATE INDEX members_user_org_idx ON public.organization_members USING btree (user_id, organization_id);
CREATE INDEX roles_org_idx ON public.user_roles USING btree (organization_id);
CREATE INDEX roles_user_org_idx ON public.user_roles USING btree (user_id, organization_id);

ALTER TABLE ONLY public.audit_logs
    ADD CONSTRAINT audit_logs_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES public.organizations(id);

ALTER TABLE ONLY public.organization_members
    ADD CONSTRAINT organization_members_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES public.organizations(id);

ALTER TABLE ONLY public.profiles
    ADD CONSTRAINT profiles_id_fkey FOREIGN KEY (id) REFERENCES auth.users(id) ON DELETE CASCADE;

ALTER TABLE ONLY public.user_roles
    ADD CONSTRAINT user_roles_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES public.organizations(id);

ALTER TABLE ONLY public.user_roles
    ADD CONSTRAINT user_roles_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

CREATE FUNCTION public.can_manage_organization(org uuid) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$ SELECT EXISTS(SELECT 1 FROM public.user_roles r JOIN public.organization_members m ON m.organization_id=r.organization_id AND m.user_id=r.user_id WHERE r.organization_id=org AND r.user_id=(select auth.uid()) AND m.active AND r.role IN ('owner','administrator')) $$;

CREATE FUNCTION public.create_organization(org_name text) RETURNS uuid
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$ DECLARE new_id uuid; caller uuid := auth.uid(); BEGIN IF caller IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF; IF char_length(btrim(org_name)) NOT BETWEEN 2 AND 120 OR org_name IS NULL THEN RAISE EXCEPTION 'Invalid organization name'; END IF; INSERT INTO public.organizations(name) VALUES(btrim(org_name)) RETURNING id INTO new_id; INSERT INTO public.organization_members(organization_id,user_id) VALUES(new_id,caller); INSERT INTO public.user_roles(organization_id,user_id,role) VALUES(new_id,caller,'owner'); INSERT INTO public.audit_logs(organization_id,actor_id,action) VALUES(new_id,caller,'organization.created'); RETURN new_id; END $$;

CREATE FUNCTION public.create_signup_profile() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$ BEGIN INSERT INTO public.profiles(id,display_name) VALUES(NEW.id,left(coalesce(NEW.raw_user_meta_data->>'display_name',''),120)); RETURN NEW; END $$;

CREATE FUNCTION public.current_organization_ids() RETURNS SETOF uuid
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$ SELECT organization_id FROM public.organization_members WHERE user_id=(select auth.uid()) AND active $$;

CREATE FUNCTION public.rename_organization(org uuid, org_name text) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$ BEGIN IF auth.uid() IS NULL OR NOT public.can_manage_organization(org) THEN RAISE EXCEPTION 'Access denied'; END IF; IF org_name IS NULL OR char_length(btrim(org_name)) NOT BETWEEN 2 AND 120 THEN RAISE EXCEPTION 'Invalid organization name'; END IF; UPDATE public.organizations SET name=btrim(org_name),updated_at=now() WHERE id=org; INSERT INTO public.audit_logs(organization_id,actor_id,action) VALUES(org,auth.uid(),'organization.renamed'); END $$;

ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organization_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE POLICY audit_read ON public.audit_logs FOR SELECT TO authenticated USING (public.can_manage_organization(organization_id));
CREATE POLICY members_read ON public.organization_members FOR SELECT TO authenticated USING (((user_id = ( SELECT auth.uid() AS uid)) AND active));
CREATE POLICY organizations_read ON public.organizations FOR SELECT TO authenticated USING ((id IN ( SELECT public.current_organization_ids() AS current_organization_ids)));
CREATE POLICY profiles_read ON public.profiles FOR SELECT TO authenticated USING ((id = ( SELECT auth.uid() AS uid)));
CREATE POLICY profiles_update ON public.profiles FOR UPDATE TO authenticated USING ((id = ( SELECT auth.uid() AS uid))) WITH CHECK ((id = ( SELECT auth.uid() AS uid)));
CREATE POLICY roles_read ON public.user_roles FOR SELECT TO authenticated USING (((user_id = ( SELECT auth.uid() AS uid)) AND (organization_id IN ( SELECT public.current_organization_ids() AS current_organization_ids))));

REVOKE ALL ON FUNCTION public.can_manage_organization(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.can_manage_organization(uuid) TO authenticated;

REVOKE ALL ON FUNCTION public.current_organization_ids() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.current_organization_ids() TO authenticated;

REVOKE ALL ON FUNCTION public.create_organization(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_organization(text) TO authenticated;

REVOKE ALL ON FUNCTION public.rename_organization(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.rename_organization(uuid, text) TO authenticated;

REVOKE ALL ON FUNCTION public.create_signup_profile() FROM PUBLIC, anon, authenticated;
