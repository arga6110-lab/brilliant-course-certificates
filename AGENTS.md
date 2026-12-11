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

## Project rules

- Admin access is a row in `public.user_roles` checked with `has_role()`; only emails in `public.admin_emails` can sign up (the `auth.users` trigger rejects others) and they get the role on sign-up. Why: roles must not live in client code or profiles.
- The member form inserts into `certificate_entries` from the browser as anon; RLS lets anon insert only rows without scores. Why: no member account exists.
- Validation, formatting, score and export rules live in `src/lib/entries.ts` with tests in `src/test/entries.test.ts`. Why: one place for rules the form, dashboard and exports share.
- Shared read queries live in `src/lib/queries.ts`; the entries query pages past the 1000-row API limit. Why: exports must contain every row.
- `class_name` is free text typed by the member (no foreign key, `classes` table unused); dashboard tabs are one per class + program level, built by `groupEntries()` (class compared with `classKey()`) in `src/lib/entries.ts`. Why: the owner wants members to type their own class name.
- Program levels come from `PROGRAM_LEVELS` in `src/lib/entries.ts` and are mirrored by a check constraint on `certificate_entries.program_level`; the column is nullable for rows saved before levels existed. Why: changing the list needs both places.
- The institution name comes from `INSTITUTION_NAME` in `src/lib/entries.ts`. Why: one place to rename.
- The public form has no link to the admin pages, and the sign-up form opens only from `/auth?daftar=1`. Why: the owner wants members to see no way to open or create an admin account.
- Entry periods are class start dates from `CALENDAR_DAYS`/`CALENDAR_YEAR` in `src/lib/entries.ts`, stored as `YYYY-MM-DD` and picked with `PeriodPicker`; older rows hold month-only `YYYY-MM` and stay valid on admin edit. Why: members must choose only dates on the course's academic calendar.
- The member form sends nothing on its own submit: it opens the review dialog in `src/routes/index.tsx`, and only that dialog's ticked "Kirim Data" inserts. Why: the owner wants members to check and confirm before data is saved.
