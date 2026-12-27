# Migration E — CRM Comercial e Direitos LGPD (SQL Proposto — NÃO Aplicado)

> **Status:** Proposta revisada e endurecida (Fase 1.1) para aplicação via Lovable no banco de **homologação** (`tjzdryjssynpxtxnsdcw`). Não executar manualmente.

---

## 1. Objetivo
Implementar as tabelas `public.crm_leads` e `public.privacy_requests` com validação server-side (`public.submit_crm_lead`), proteção contra manipulação de campos administrativos LGPD por trigger + `GRANT` por coluna + RLS (P9), e trilha de auditoria automática para solicitações LGPD.

## 2. Pré-requisitos
- **Migrations 0, A, B e C** aplicadas.

## 3. Dependências
- `public.profiles`, `public.audit_logs`, `public.has_platform_permission(text)`.

## 4. SQL Completo

```sql
-- ============================================================================
-- MIGRATION E: CRM COMERCIAL E LGPD (REVISÃO FASE 1.1)
-- Ambiente alvo: tjzdryjssynpxtxnsdcw (Homologação)
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 4.1 Tabela crm_leads (comercial global EVORA)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.crm_leads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  email text NOT NULL,
  phone text,
  company text,
  event_type text,
  estimated_participants integer CHECK (estimated_participants IS NULL OR estimated_participants > 0),
  need text NOT NULL,
  source text NOT NULL DEFAULT 'website',
  privacy_notice_version text NOT NULL,
  consent_at timestamptz NOT NULL DEFAULT now(),
  status text NOT NULL DEFAULT 'new' CHECK (
    status IN ('new', 'qualified', 'meeting_scheduled', 'proposal_sent', 'negotiating', 'won', 'lost', 'completed')
  ),
  submitted_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS crm_leads_status_submitted_idx
  ON public.crm_leads (status, submitted_at DESC);

CREATE INDEX IF NOT EXISTS crm_leads_email_submitted_idx
  ON public.crm_leads (lower(email), submitted_at DESC);

ALTER TABLE public.crm_leads ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.crm_leads FROM PUBLIC, anon, authenticated;
GRANT SELECT, UPDATE (status) ON TABLE public.crm_leads TO authenticated;
GRANT ALL ON TABLE public.crm_leads TO service_role;

DROP POLICY IF EXISTS "crm_leads_admin_read" ON public.crm_leads;
CREATE POLICY "crm_leads_admin_read" ON public.crm_leads
  FOR SELECT TO authenticated
  USING (public.has_platform_permission('crm.leads.view'));

DROP POLICY IF EXISTS "crm_leads_admin_update" ON public.crm_leads;
CREATE POLICY "crm_leads_admin_update" ON public.crm_leads
  FOR UPDATE TO authenticated
  USING (public.has_platform_permission('crm.leads.manage'))
  WITH CHECK (public.has_platform_permission('crm.leads.manage'));

-- ----------------------------------------------------------------------------
-- 4.2 RPC submit_crm_lead(...) — Validação server-side + deduplicação (P4)
-- Nota de segurança: deduplicação por e-mail (10 min) no banco não substitui
-- rate limiting por IP/CAPTCHA na Server Function/Edge antes da abertura pública.
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.submit_crm_lead(
  p_name text,
  p_email text,
  p_need text,
  p_privacy_notice_version text,
  p_phone text DEFAULT NULL,
  p_company text DEFAULT NULL,
  p_event_type text DEFAULT NULL,
  p_estimated_participants integer DEFAULT NULL,
  p_source text DEFAULT 'website'
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_name text;
  v_email text;
  v_need text;
  v_notice text;
  v_phone text;
  v_company text;
  v_event_type text;
  v_source text;
  v_lead_id uuid;
BEGIN
  v_name := btrim(regexp_replace(COALESCE(p_name, ''), '[[:cntrl:]]', '', 'g'));
  v_email := lower(btrim(COALESCE(p_email, '')));
  v_need := btrim(regexp_replace(COALESCE(p_need, ''), '[[:cntrl:]]', ' ', 'g'));
  v_notice := btrim(COALESCE(p_privacy_notice_version, ''));
  v_phone := NULLIF(left(btrim(COALESCE(p_phone, '')), 40), '');
  v_company := NULLIF(left(btrim(COALESCE(p_company, '')), 120), '');
  v_event_type := NULLIF(left(btrim(COALESCE(p_event_type, '')), 80), '');
  v_source := COALESCE(NULLIF(left(btrim(COALESCE(p_source, '')), 60), ''), 'website');

  IF char_length(v_name) < 2 OR char_length(v_name) > 120 THEN
    RAISE EXCEPTION 'invalid_name: informe nome entre 2 e 120 caracteres.';
  END IF;

  IF v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' OR char_length(v_email) > 254 THEN
    RAISE EXCEPTION 'invalid_email: e-mail inválido.';
  END IF;

  IF char_length(v_need) < 10 OR char_length(v_need) > 2000 THEN
    RAISE EXCEPTION 'invalid_need: descreva sua necessidade entre 10 e 2000 caracteres.';
  END IF;

  IF char_length(v_notice) < 1 OR char_length(v_notice) > 40 THEN
    RAISE EXCEPTION 'invalid_privacy_notice: versão da política de privacidade obrigatória.';
  END IF;

  IF p_estimated_participants IS NOT NULL AND (p_estimated_participants <= 0 OR p_estimated_participants > 10000000) THEN
    RAISE EXCEPTION 'invalid_participants: quantidade estimada inválida.';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.crm_leads cl
    WHERE lower(cl.email) = v_email
      AND cl.submitted_at > now() - interval '10 minutes'
  ) THEN
    RAISE EXCEPTION 'rate_limited: solicitação recente já registrada para este e-mail.';
  END IF;

  INSERT INTO public.crm_leads (
    name,
    email,
    phone,
    company,
    event_type,
    estimated_participants,
    need,
    source,
    privacy_notice_version,
    status
  )
  VALUES (
    v_name,
    v_email,
    v_phone,
    v_company,
    v_event_type,
    p_estimated_participants,
    v_need,
    v_source,
    v_notice,
    'new'
  )
  RETURNING id INTO v_lead_id;

  RETURN v_lead_id;
END;
$$;

REVOKE ALL ON FUNCTION public.submit_crm_lead(text, text, text, text, text, text, text, integer, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.submit_crm_lead(text, text, text, text, text, text, text, integer, text) TO anon, authenticated, service_role;

-- ----------------------------------------------------------------------------
-- 4.3 Tabela privacy_requests (LGPD) com proteção por coluna, RLS e trigger (P9)
-- Nota legal: exclusão/eliminação respeita obrigações legais de retenção.
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.privacy_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  request_type text NOT NULL CHECK (request_type IN ('access', 'correction', 'export', 'deletion')),
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_review', 'completed', 'rejected')),
  notes text,
  internal_notes text,
  resolved_by uuid REFERENCES public.profiles(id),
  requested_at timestamptz NOT NULL DEFAULT now(),
  resolved_at timestamptz
);

CREATE INDEX IF NOT EXISTS privacy_requests_user_idx
  ON public.privacy_requests (user_id, requested_at DESC);

-- Trigger de proteção e auditoria automática de privacy_requests
CREATE OR REPLACE FUNCTION public.guard_privacy_request_fields()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
BEGIN
  IF TG_OP = 'INSERT' THEN
    -- Força estado inicial controlado pelo servidor mesmo em chamadas privilegiadas
    NEW.status := 'open';
    NEW.internal_notes := NULL;
    NEW.resolved_by := NULL;
    NEW.resolved_at := NULL;
    NEW.requested_at := now();

    INSERT INTO public.audit_logs (organization_id, actor_id, action, target_type, target_id, metadata)
    VALUES (
      NULL,
      COALESCE(v_uid, NEW.user_id),
      'privacy_request.created',
      'privacy_request',
      NEW.id::text,
      jsonb_build_object('request_type', NEW.request_type)
    );
    RETURN NEW;
  END IF;

  -- UPDATE: impede alteração de campos imutáveis da requisição original
  NEW.id := OLD.id;
  NEW.user_id := OLD.user_id;
  NEW.request_type := OLD.request_type;
  NEW.requested_at := OLD.requested_at;

  IF NEW.status IN ('completed', 'rejected') AND OLD.status IS DISTINCT FROM NEW.status THEN
    NEW.resolved_by := COALESCE(v_uid, NEW.resolved_by);
    NEW.resolved_at := now();
  END IF;

  INSERT INTO public.audit_logs (organization_id, actor_id, action, target_type, target_id, metadata)
  VALUES (
    NULL,
    COALESCE(v_uid, OLD.user_id),
    'privacy_request.updated',
    'privacy_request',
    NEW.id::text,
    jsonb_build_object('old_status', OLD.status, 'new_status', NEW.status)
  );

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.guard_privacy_request_fields() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_guard_privacy_request_fields ON public.privacy_requests;
CREATE TRIGGER trg_guard_privacy_request_fields
  BEFORE INSERT OR UPDATE ON public.privacy_requests
  FOR EACH ROW
  EXECUTE FUNCTION public.guard_privacy_request_fields();

ALTER TABLE public.privacy_requests ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.privacy_requests FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT (user_id, request_type, notes) ON TABLE public.privacy_requests TO authenticated;
GRANT UPDATE (status, internal_notes, resolved_by, resolved_at) ON TABLE public.privacy_requests TO authenticated;
GRANT ALL ON TABLE public.privacy_requests TO service_role;

DROP POLICY IF EXISTS "privacy_requests_read_own_or_admin" ON public.privacy_requests;
CREATE POLICY "privacy_requests_read_own_or_admin" ON public.privacy_requests
  FOR SELECT TO authenticated
  USING (
    user_id = auth.uid()
    OR public.has_platform_permission('platform.privacy.manage')
  );

DROP POLICY IF EXISTS "privacy_requests_insert_own" ON public.privacy_requests;
CREATE POLICY "privacy_requests_insert_own" ON public.privacy_requests
  FOR INSERT TO authenticated
  WITH CHECK (
    user_id = auth.uid()
    AND status = 'open'
    AND internal_notes IS NULL
    AND resolved_by IS NULL
    AND resolved_at IS NULL
  );

DROP POLICY IF EXISTS "privacy_requests_update_admin" ON public.privacy_requests;
CREATE POLICY "privacy_requests_update_admin" ON public.privacy_requests
  FOR UPDATE TO authenticated
  USING (public.has_platform_permission('platform.privacy.manage'))
  WITH CHECK (public.has_platform_permission('platform.privacy.manage'));
```

## 5. Grants e Revokes
- `crm_leads`: `SELECT, UPDATE (status)` para `authenticated`; `submit_crm_lead` com `EXECUTE` para `anon, authenticated, service_role`.
- `privacy_requests`: `SELECT, INSERT (user_id, request_type, notes)` e `UPDATE (status, internal_notes, resolved_by, resolved_at)` para `authenticated` (controlado por RLS).

## 6. RLS
- `crm_leads_admin_read`, `crm_leads_admin_update` (somente equipe comercial/super_admin via `has_platform_permission`).
- `privacy_requests_read_own_or_admin`, `privacy_requests_insert_own`, `privacy_requests_update_admin`.

## 7. Funções
- `submit_crm_lead(...)` (`SECURITY DEFINER`, `SET search_path = public`).
- `guard_privacy_request_fields()` (`SECURITY DEFINER`, `SET search_path = public`).

## 8. Triggers
- `trg_guard_privacy_request_fields` (`BEFORE INSERT OR UPDATE ON public.privacy_requests`).

## 9. Índices
- `crm_leads_status_submitted_idx`, `crm_leads_email_submitted_idx`, `privacy_requests_user_idx`.

## 10. Seeds
- Nenhum seed nesta migration.

## 11. Validações
- Validação de nome, e-mail, necessidade, versão de privacidade e participantes em `submit_crm_lead`.
- Trigger garante imutabilidade de campos originais e preenchimento automático de `resolved_by`/`resolved_at` em `privacy_requests`.

## 12. Testes
1. `anon` tenta `SELECT` em `crm_leads` -> falha.
2. Reenvio do mesmo e-mail em < 10 min -> falha (`rate_limited`).
3. Titular tenta inserir `status = 'completed'` em `privacy_requests` -> falha por `GRANT` por coluna + `WITH CHECK`.
4. Titular A consulta `privacy_requests` do Titular B -> 0 linhas.

## 13. Critérios de Sucesso
- Leads privados ao comercial EVORA; titular LGPD isolado e auditado.

## 14. Riscos
- Sem rate limit por IP/CAPTCHA na camada web/Edge, um atacante pode enviar leads com e-mails distintos; manter formulário público `/contato` desabilitado até configuração dessa camada.

## 15. Rollback
- Reexecutável com `IF NOT EXISTS` / `CREATE OR REPLACE`. Rollback: remover RPC, trigger e tabelas `privacy_requests`, `crm_leads` (apenas se sem dados operacionais).

## 16. Pós-condições
- Pacote completo da Fase 1 (Migrations 0 e A–E) pronto para revisão final e aplicação controlada em homologação.
