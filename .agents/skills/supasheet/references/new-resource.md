# Creating a New Resource (Table / Module)

The complete, ordered checklist for adding a table (or a whole schema module) to Supasheet. Follow every step — missing grants or the final metadata refresh are the most common failure modes.

## 0. Migration file

```
supabase/migrations/<YYYYMMDDHHMMSS>_<module>.sql
```

Requires the base Supasheet migrations (`supabase/migrations/*`) to already be applied.

## 1. Schema

One Postgres schema per business domain (`crm`, `desk`, `hr`, …). `public` works too for simple projects. Grant schema usage to `authenticated` (every signed-in role inherits it); add `anon` only if the schema holds intentionally public data.

```sql
create schema if not exists app;

grant usage on schema app to authenticated;
```

## 2. Enums (must commit before use)

Postgres cannot use an enum value in the same transaction that added it, so wrap enum DDL in an explicit `begin; ... commit;` block at the top of the migration. There's no permission enum to extend anymore — only genuine domain enums like statuses.

```sql
begin;

create type app.ticket_status as enum ('open', 'in_progress', 'resolved', 'closed');

commit;
```

## 3. Replica users view (required per schema)

PostgREST resolves joins within a single schema, so FKs to `supasheet.users` cannot be embedded directly. Create a same-name replica view in your schema. The FK constraints still reference the real table — a FK can never target a view.

```sql
create
or replace view app.users
with
  (security_invoker = true) as
select
  *
from
  supasheet.users;

revoke all on app.users
from
  public,
  anon,
  authenticated,
  service_role;

grant
select
  on app.users to authenticated;
```

Apply the same pattern for any other cross-schema table you need to join/lookup.

## 4. Table

Use `supasheet.*` domain types for rich UI columns (see `data-types.md`) and attach JSON comments (see `table-metadata.md`).

```sql
create table app.tickets (
  id uuid primary key default extensions.uuid_generate_v4 (),
  title varchar(255) not null,
  description supasheet.RICH_TEXT,
  status app.ticket_status not null default 'open',
  attachment supasheet.file,
  user_id uuid default auth.uid () references supasheet.users (id) on delete set null,
  created_at timestamptz default current_timestamp,
  updated_at timestamptz default current_timestamp
);

comment on table app.tickets is '{
    "icon": "Ticket",
    "display": "block",
    "query": {
        "sort": [{"id": "created_at", "desc": true}],
        "join": [{"table": "users", "on": "user_id", "columns": ["name", "email"]}]
    }
}';

comment on column app.tickets.status is '{
    "values": {
        "open":        {"variant": "info", "icon": "CircleDot"},
        "in_progress": {"variant": "warning", "icon": "Loader"},
        "resolved":    {"variant": "success", "icon": "CheckCircle2"},
        "closed":      {"variant": "secondary", "icon": "XCircle"}
    }
}';

comment on column app.tickets.attachment is '{"accept": "*", "maxFiles": 5}';
```

## 5. Grants (revoke first, then grant exactly what's needed, per role)

Nothing is visible until a role holds a `select` grant on it. Most resources need only the built-in roles: grant what every signed-in user may do to `authenticated`, and the extras (typically delete) to `x-admin`, which inherits `authenticated`'s grants. Add a custom role only when signed-in users need a finer split (see `rules/roles-permissions.md`).

```sql
revoke all on table app.tickets
from
  public,
  anon,
  authenticated,
  service_role;

-- every signed-in user (x-admin and custom roles inherit this)
grant
select
,
  insert,
update on table app.tickets to authenticated;

-- admins additionally
grant delete on table app.tickets to "x-admin";
```

Variants: junction tables get `select, insert, delete` to `authenticated` (no update); singletons get `select` to `authenticated` and `insert, update` to `x-admin` (no delete); report/widget/chart views get `select` to `authenticated` only.

## 6. Row Level Security

Grants already decided who can attempt an operation, so most policies are trivial `using (true)`. Add `user_id = auth.uid()` when rows are owner-scoped, or a `pg_has_role(current_user, '<role>', 'member')` clause for a role-based row override.

```sql
alter table app.tickets enable row level security;

create policy tickets_select on app.tickets for
select
  to authenticated using (true);

create policy tickets_insert on app.tickets for insert to authenticated
with
  check (true);

create policy tickets_update on app.tickets for
update to authenticated using (true)
with
  check (true);

create policy tickets_delete on app.tickets for delete to authenticated using (true);
```

## 7. Indexes

Index FK columns, filtered columns (status/enums), and default-sort columns.

```sql
create index idx_app_tickets_user_id on app.tickets (user_id);

create index idx_app_tickets_status on app.tickets (status);

create index idx_app_tickets_created_at on app.tickets (created_at desc);
```

## 8. Triggers (optional but standard)

- Audit logging → see `audit-logs.md`
- Notifications → see `notifications.md`
- `updated_at` maintenance: `supasheet.set_updated_at()` / `supasheet.set_updated_by()` are available.

## 9. Refresh the metadata catalog (always last)

`supasheet.tables/columns/views/materialized_views` are materialized views. They do NOT refresh automatically — every migration that touches DDL or comments must end with:

```sql
select
  supasheet.refresh_metadata ();
```

## 10. Expose the schema to PostgREST

`supabase/config.toml` — add the schema to BOTH arrays (the `supasheet` schema must always stay listed):

```toml
[api]
schemas = ["public", "graphql_public", "supasheet", "app"]
extra_search_path = ["public", "extensions", "supasheet", "app"]
```

Then `pnpm supabase stop && pnpm supabase start` (local) or set "Exposed schemas" in Project Settings → Data API (cloud).

## 11. Regenerate TypeScript types

```bash
pnpm supabase gen types typescript --local --schema public --schema supasheet --schema app > src/lib/database.types.ts
```

## Variants

### Junction table (many-to-many)

Insert/delete only, hidden from the sidebar. `inline_form` isn't required for this — the table already renders as a tab on the parent's detail page via its FK, with rows opening in the sheet overlay regardless. Setting `inline_form: true` additionally makes the table's own standalone views (if ever reached directly) use the sheet overlay too:

```sql
comment on table app.ticket_watchers is '{
    "icon": "UserPlus",
    "inline_form": true,
    "display": "none",
    "query": {
        "join": [
            {"table": "tickets", "on": "ticket_id", "columns": ["title", "status"]},
            {"table": "users", "on": "user_id", "columns": ["name", "email"]}
        ]
    }
}';
```

Grant `select, insert, delete` only; add a `unique (ticket_id, user_id)` constraint.

### Singleton (settings table)

```sql
comment on table app.settings is '{"icon": "Settings", "display": "block", "singleton": true, ...}';
```

Grant `select, insert, update` only (no delete grant). The UI opens the single record directly.

### Materialized view resource

Same comment shape as tables, `select` grant only. Needs a unique index for `refresh materialized view concurrently`. Remember: `supasheet.refresh_metadata()` refreshes the _catalog_; `refresh materialized view app.my_mv` refreshes the _data_.

## Authoritative sources

- `supabase/demo.sql` — full worked module (clients/projects/tasks/invoices), including junction (`project_members`) and singleton (`workspace_settings`).
- `supabase/examples/*.sql` — per-domain modules; `supabase/examples/apply.sh` applies them. Each module uses the grant-based model above (per-role `grant ... to "x-admin"`), with matching `*_seed.sql` demo data.
- `supabase/config.toml` — commented-out arrays show how example schemas are enabled.
