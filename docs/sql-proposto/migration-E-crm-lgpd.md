# Migration E — CRM Comercial e Direitos LGPD (SQL Proposto — NÃO Aplicado)

> **Status:** Proposta revisável para aplicação via Lovable no banco de **homologação** (`tjzdryjssynpxtxnsdcw`). Não executar manualmente.

---

## 1. Objetivo

Implementar as tabelas `public.crm_leads` e `public.privacy_requests` com validação server-side (`public.submit_crm_lead`), proteção anti-spam/duplicidade e restrição estrita de campos para o titular LGPD (correção do achado **P9**).

---

## 2. Pré-requisitos e Dependências

- **Migrations 0, A, B e C** aplicadas.

---

## 3. Alterações, Índices, Grants, Políticas RLS e Funções (SQL Completo)

```sql
-- ============================================================================
-- MIGRATION E: CRM COMERCIAL E LGPD
-- Ambiente alvo: tjzdryjssynpxtxnsdcw (Homologação)
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 3.1 Tabela crm_leads (comercial global EVORA)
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
  privacy_notice_version text NOT NULL,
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
-- 3.2 RPC submit_crm_lead(...) — Validação server-side + anti-spam (P4)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.submit_crm_lead(
  p_name text,
  p_email text,
  p_need text,
  p_privacy_notice_version text,
  p_phone text DEFAULT NULL,
  p_company text DEFAULT NULL,
  p_event_type text DEFAULT NULL,
  p_estimated_participants integer DEFAULT NULL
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
  v_lead_id uuid;
BEGIN
  v_name := btrim(regexp_replace(COALESCE(p_name, ''), '[[:cntrl:]]', '', 'g'));
  v_email := lower(btrim(COALESCE(p_email, '')));
  v_need := btrim(regexp_replace(COALESCE(p_need, ''), '[[:cntrl:]]', ' ', 'g'));
  v_notice := btrim(COALESCE(p_privacy_notice_version, ''));
  v_phone := NULLIF(left(btrim(COALESCE(p_phone, '')), 40), '');
  v_company := NULLIF(left(btrim(COALESCE(p_company, '')), 120), '');
  v_event_type := NULLIF(left(btrim(COALESCE(p_event_type, '')), 80), '');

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

  -- Proteção contra spam/duplicidade: bloqueia reenvio do mesmo e-mail nos últimos 10 minutos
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
    v_notice,
    'new'
  )
  RETURNING id INTO v_lead_id;

  RETURN v_lead_id;
END;
$$;

REVOKE ALL ON FUNCTION public.submit_crm_lead(text, text, text, text, text, text, text, integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.submit_crm_lead(text, text, text, text, text, text, text, integer) TO anon, authenticated, service_role;

-- ----------------------------------------------------------------------------
-- 3.3 Tabela privacy_requests (LGPD) com restrição estrita de campos (P9)
-- ----------------------------------------------------------------------------
-- Nota legal: exclusão/eliminação respeita obrigações legais de retenção
-- (ex.: registros fiscais, auditoria e prevenção a fraudes).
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

ALTER TABLE public.privacy_requests ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.privacy_requests FROM PUBLIC, anon, authenticated;
-- P9: Titular só pode inserir colunas de requisição (user_id, request_type, notes)
GRANT SELECT, INSERT (user_id, request_type, notes) ON TABLE public.privacy_requests TO authenticated;
-- Equipe autorizada atualiza apenas status, internal_notes, resolved_by, resolved_at
GRANT UPDATE (status, internal_notes, resolved_by, resolved_at) ON TABLE public.privacy_requests TO authenticated;
GRANT ALL ON TABLE public.privacy_requests TO service_role;

DROP POLICY IF EXISTS "privacy_requests_read_own_or_admin" ON public.privacy_requests;
CREATE POLICY "privacy_requests_read_own_or_admin" ON public.privacy_requests
  FOR SELECT TO authenticated
  USING (
    user_id = auth.uid()
    OR public.has_platform_permission('platform.privacy.manage')
  );

-- P9: Garante que titular não injeta status administrativo nem campos de resolução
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

---

## 4. Testes de Verificação

1. `anon` tenta `SELECT * FROM public.crm_leads` -> falha por `REVOKE` + RLS.
2. Duas chamadas consecutivas a `submit_crm_lead` com mesmo e-mail -> segunda falha (`rate_limited`).
3. Titular tenta inserir em `privacy_requests` com `status = 'completed'` ou `resolved_at = now()` -> falha por `GRANT INSERT (user_id, request_type, notes)` e `WITH CHECK` (P9).
4. Titular A tenta ler `privacy_requests` do Titular B -> retorna 0 linhas.

---

## 5. Critérios de Sucesso

- Leads gravados exclusivamente via `submit_crm_lead` com validação server-side.
- Titular LGPD isolado aos próprios registros e impedido de manipular campos internos.

---

## 6. Plano de Rollback

- Remover `submit_crm_lead`, `privacy_requests` e `crm_leads` se não houver dados em uso.
