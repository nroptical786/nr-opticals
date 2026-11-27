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
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules

- Shop sign-in is mobile number (or account ID) + 6-digit PIN, verified only in `src/lib/pin-auth.server.ts`, which maps each account to a Cloud auth user with a private generated email and a server-derived password. Why: keeps the original PIN experience while every request carries a real Cloud session that RLS can trust.
- Roles live in `public.user_roles` and are synced from `accounts.role` on the server; never trust role headers or body fields. Why: client-supplied roles were the main privilege-escalation risk in the original app.
- Privileged app actions go through `/api/*` handled by `src/lib/server-api.server.ts`, which re-checks the bearer session on every call; the browser attaches it via `apiFetch`. Why: one audited entry point for staff and payment actions.
- Customer QR links must use a publicly reachable origin (`src/lib/app-url.ts`); never localhost or the editor preview. Why: customers scan them on their own phones.
- Shop logins are created only by `provisionAuthUser` with a private `@accounts.opticare.app` email; the shared database's older nr signup trigger skips that domain. Why: otherwise the nr trigger inserts a duplicate empty mobile number and every new login fails — keep the domain in step with the trigger.
- All rendered logos resolve through `src/lib/brand.ts` and shared logo components; installation assets use real, size-correct PNG exports with versioned references. Why: a replacement stays consistent across public, authenticated, browser and offline surfaces without touching business logic.
