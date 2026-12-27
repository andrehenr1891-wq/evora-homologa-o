# Migration A — Evolução do Modelo Existente (SQL Proposto — NÃO Aplicado)

> **Status:** Proposta revisável para aplicação via Lovable no banco de **homologação** (`tjzdryjssynpxtxnsdcw`). Não executar manualmente.

---

## 1. Objetivo

Evoluir de forma aditiva e compatível as tabelas `profiles`, `organizations` e `audit_logs`, resolvendo os achados **P8** (reutilização de `audit_org_time_idx` sem duplicação) e **P10** (políticas não redundantes), e protegendo registros globais de `audit_logs` quando `organization_id` se torna opcional.

---

## 2. Pré-requisitos e Dependências

- **Migration 0** aplicada com sucesso.

---

## 3. Alterações, Grants, Índices e Políticas RLS (SQL Completo)

```sql
-- ============================================================================
-- MIGRATION A: EVOLUÇÃO DO MODELO EXISTENTE
-- Ambiente alvo: tjzdryjssynpxtxnsdcw (Homologação)
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 3.1 profiles: phone e updated_at
-- ----------------------------------------------------------------------------
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS phone text,
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

-- Atualiza grant de UPDATE controlado em profiles para incluir phone
REVOKE UPDATE ON public.profiles FROM authenticated;
GRANT UPDATE (display_name, phone, preferences) ON public.profiles TO authenticated;

-- Trigger para atualizar updated_at automaticamente em profiles e organizations
CREATE OR REPLACE FUNCTION public.touch_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.touch_updated_at() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.touch_updated_at();

-- Consolidação de política de leitura em profiles (P10: evitar políticas redundantes)
-- Nota: na Migration C será adicionada a condição OR public.is_platform_admin().
DROP POLICY IF EXISTS "profiles_read_own" ON public.profiles;
DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
CREATE POLICY "profiles_read_self" ON public.profiles
  FOR SELECT TO authenticated
  USING (id = auth.uid());

-- ----------------------------------------------------------------------------
-- 3.2 organizations: slug e status
-- ----------------------------------------------------------------------------
ALTER TABLE public.organizations
  ADD COLUMN IF NOT EXISTS slug text,
  ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'active';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'organizations_status_check'
      AND conrelid = 'public.organizations'::regclass
  ) THEN
    ALTER TABLE public.organizations
      ADD CONSTRAINT organizations_status_check
      CHECK (status IN ('active', 'suspended', 'archived'));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'organizations_slug_format_check'
      AND conrelid = 'public.organizations'::regclass
  ) THEN
    ALTER TABLE public.organizations
      ADD CONSTRAINT organizations_slug_format_check
      CHECK (slug IS NULL OR slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$');
  END IF;
END;
$$;

CREATE UNIQUE INDEX IF NOT EXISTS organizations_slug_unique_idx
  ON public.organizations (lower(slug))
  WHERE slug IS NOT NULL;

DROP TRIGGER IF EXISTS trg_organizations_updated_at ON public.organizations;
CREATE TRIGGER trg_organizations_updated_at
  BEFORE UPDATE ON public.organizations
  FOR EACH ROW
  EXECUTE FUNCTION public.touch_updated_at();

-- ----------------------------------------------------------------------------
-- 3.3 audit_logs: auditoria global opcional + metadados + proteção contra vazamento
-- ----------------------------------------------------------------------------
ALTER TABLE public.audit_logs
  ALTER COLUMN organization_id DROP NOT NULL,
  ADD COLUMN IF NOT EXISTS target_type text,
  ADD COLUMN IF NOT EXISTS target_id text,
  ADD COLUMN IF NOT EXISTS metadata jsonb NOT NULL DEFAULT '{}'::jsonb;

-- P8: Reutiliza o índice audit_org_time_idx já existente em (organization_id, occurred_at desc).
-- NÃO criar índice duplicado (ex.: audit_logs_org_occurred_idx).
CREATE INDEX IF NOT EXISTS audit_logs_actor_occurred_idx
  ON public.audit_logs (actor_id, occurred_at DESC);

-- Revisão de política de leitura organizacional:
-- Garante que registros globais (organization_id IS NULL) NUNCA sejam visíveis
-- para usuários comuns de organizações.
DROP POLICY IF EXISTS "audit_logs_read_org" ON public.audit_logs;
DROP POLICY IF EXISTS "Organization managers can view audit logs" ON public.audit_logs;
CREATE POLICY "audit_logs_read_org_managers" ON public.audit_logs
  FOR SELECT TO authenticated
  USING (
    organization_id IS NOT NULL
    AND public.can_manage_organization(organization_id)
  );
```

---

## 4. Testes de Verificação

1. Inserir dois registros em `organizations` com `slug` `'Minha-Org'` e `'minha-org'` -> segundo deve falhar por unicidade case-insensitive ou formato inválido (maiúsculas rejeitadas por `organizations_slug_format_check`).
2. Inserir registro em `audit_logs` com `organization_id = NULL` e consultar como usuário comum (owner de uma organização) -> deve retornar 0 linhas (sem vazamento de auditoria global).
3. Verificar via `pg_indexes` que `audit_org_time_idx` permanece único para `(organization_id, occurred_at)` e `audit_logs_actor_occurred_idx` foi criado.

---

## 5. Critérios de Sucesso

- Colunas adicionadas sem perda de dados.
- `audit_org_time_idx` preservado sem duplicidade (P8).
- Registros globais de `audit_logs` (`organization_id IS NULL`) inacessíveis a usuários não-plataforma.

---

## 6. Plano de Rollback

- Remover políticas/triggers criados e dropar colunas adicionadas apenas se não houver dados em produção/homologação dependentes delas. Nunca dropar `audit_logs`.
