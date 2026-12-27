<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Public foundation

- Keep public EVORA pages inside the shared SiteShell and mark planned products as unavailable until validated; this prevents the institutional presentation from implying operational modules.

## Identity and organization access

- Keep identity session state in the root SessionProvider, protected pages under the client-gated authenticated layout, and organization writes in caller-authenticated server functions backed by transactional database functions; this keeps navigation, RLS and mutations consistent without privileged browser writes.

## Environment isolation

- Reserve production (`wcmedqcbcijaasuuiysd`) as strictly blocked; keep Lovable Cloud (`tjzdryjssynpxtxnsdcw`) as reference during transition to the dedicated Supabase homologation project.

## Controlled Supabase CLI migrations (approved governance)

- `supabase/migrations/` is authorized exclusively for sequentially versioned SQL migrations (`0 -> A -> B -> C -> D -> E`) derived from reviewed `docs/sql-proposto/` files, with SHA-256 tracking, individual validation, and explicit authorization per remote execution. Never edit already-applied migrations in place.
- `src/integrations/supabase/types.ts` may be regenerated exclusively via the official Supabase CLI (`supabase gen types typescript`), never edited by hand.
- `drizzle/` remains protected and must not be edited manually.
