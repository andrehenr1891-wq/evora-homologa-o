# EVORA 2.0 — Mapa Arquitetural (Fase A)

## Stack Validada (Preservada)
- **Frontend & SSR:** TanStack Start (`@tanstack/react-start`), TanStack Router (`src/routeTree.gen.ts`), React 19, Vite 8, Nitro (`.output/server/wrangler.json`).
- **UI:** Tailwind CSS 4, shadcn/ui + Radix UI, Lucide React, Recharts, Rich Text Editor customizado (`src/components/ui/rich-text-editor.tsx` + `src/lib/sanitize-html.ts`).
- **Estado & Validação:** TanStack React Query, Zod, React Hook Form.
- **Backend & Dados:** Server Functions (`src/lib/*.functions.ts` com `requireSupabaseAuth`), PostgreSQL 17.12 (`nphsdnpskxagiycbhuep`), Supabase Auth, Supabase Storage (`event-documents`, `event-photos`, `event-media`), 23 migrations em `supabase/migrations/`.
- **Qualidade:** Vitest (20 arquivos / 61 testes), Playwright (6 testes E2E públicos), ESLint, TypeScript `strict`.

## Fluxo de Dados Atual
1. **Navegador** → TanStack Router → Loader/Server Function (`createServerFn`).
2. **Server Functions autenticadas** → Middleware `requireSupabaseAuth` → Supabase Client com JWT do usuário → RLS + RPCs `SECURITY DEFINER`.
3. **Rotas Públicas (`/`, `/ingressos`, `/e/$slug`)** → Cliente `anon` com `GRANT SELECT` restrito a `status = 'published' AND visibility = 'public'` + RPC `validate_public_coupon`.
4. **Webhooks (`/api/webhooks/$provider`)** → Validação `timingSafeEqual` → `payment_webhook_events` (usando `SUPABASE_SERVICE_ROLE_KEY` no servidor).
