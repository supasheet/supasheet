# RBAC: Native Roles, Grants, and the Custom Access Token Hook

Authorization is database-backed, but with no `user_roles`/`role_permissions`
tables. Roles are real Postgres roles; access is real `GRANT`s; the JWT's
`role` claim (read by PostgREST to `SET ROLE`) _is_ the mechanism — this is
one of the rare cases where deriving authorization from the JWT is correct,
because the claim only ever selects among roles that already have real,
independently-verified Postgres grants. Nothing sensitive is _decided_ by the
claim itself.

## The pieces (base migration `20250523000822_roles.sql`)

Supasheet creates exactly one role, `x-admin` — later core migrations
structurally depend on it (its grants/policies on `supasheet.users` and
`supasheet.audit_logs`). Together with Supabase's built-in `anon` and
`authenticated` that is usually all a project needs (see "Built-in roles"):

```sql
-- real, nologin Postgres roles — no app-level enum wraps them, pg_roles is
-- the source of truth for which roles exist
create role "x-admin" nologin;

grant "x-admin" to authenticator;

-- lets PostgREST SET ROLE
grant authenticated to "x-admin";

-- inherits authenticated's grants; `to authenticated` policies still apply
supasheet.has_role (requested_role text) returns boolean -- pg_has_role(current_user, requested_role, 'member')
supasheet.whoami () returns jsonb -- { user_id, role, current_user } — debug/UI helper
supasheet.custom_access_token (event jsonb) returns jsonb -- the Auth Hook (see below)
```

Neither `app_permission` nor `app_role` exist — there's nothing to validate a permission
string against, since grants are the source of truth.

## Built-in roles

Three roles exist on every install, all NOLOGIN and reached only through
`authenticator`'s per-request `SET ROLE`:

- `anon` (Supabase) — requests with no signed-in user. Grant to it only for
  intentionally public data.
- `authenticated` (Supabase) — every signed-in user. A user with no assigned
  role runs as exactly this, and every other role is a member of it, so a
  grant to `authenticated` means "all signed-in users". This is the default
  target for grants.
- `x-admin` (Supasheet) — super-admin: the only role with broad
  `supasheet.users` access, the admin-\* edge functions, all audit logs, and
  every `pg_has_role`-based admin override. Inherits `authenticated`'s grants,
  so grant it only the extras. Always keep at least one x-admin.

A new user (sign-up, invite, or admin-created) gets no role assigned and runs
as `authenticated` until an x-admin assigns one via the Users > Security tab.
Because of that, a grant to `authenticated` reaches every account that can
sign in. Supasheet therefore ships with public sign-ups **off**
(`enable_signup = false` in `supabase/config.toml`; the managed installer
disables them by default too), so accounts exist only when an x-admin
creates or invites them. Enabling sign-ups is the project owner's choice; once
on, use a custom role for data that self-registered accounts must not see.

Custom roles (below) are only needed to split signed-in users further than
"everyone" vs "admins". `supabase/seed.sql` has a commented-out reference
scaffold for `"user"`/`"admin"` roles (plus a trigger to auto-assign
`"user"` on sign-up) if you want those as a starting point.

## The Custom Access Token Hook

`supasheet.custom_access_token(event jsonb)` runs on every token
issuance/refresh (registered in `supabase/config.toml` under
`[auth.hook.custom_access_token]`). It reads
`event->'claims'->'app_metadata'->>'role'`, checks the value is a real row in
`pg_roles`, and if so copies it into the top-level `role` claim of the JWT.
PostgREST reads that claim and does `SET ROLE <claim>` for the request — that
`SET ROLE` is what makes `current_user` equal the caller's assigned role
everywhere else (RLS, `has_table_privilege`, `pg_has_role`).

Revoked from every client-reachable role — `supabase_auth_admin` only, never
reachable via the Data API.

If the role is missing/invalid, the claim is left untouched (falls back to
plain `authenticated` — the user gets exactly what is granted to every
signed-in user, nothing more).

**Role changes only take effect on the next token issuance/refresh** — an
already-issued JWT keeps its old role until the client calls
`supabase.auth.refreshSession()` or logs in again.

## Canonical RLS + grant set

Grants gate the operation at the SQL level; RLS gates row visibility. Most
tables need only a trivial RLS policy since the grant already decided who can
attempt the operation:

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

Owner-scoped variant — plain ownership, no permission check needed (the grant
already restricted which roles can even attempt the operation):

```sql
using (user_id = auth.uid ())
```

Admin-style row override — a specific role sees rows an ownership check would
otherwise hide, as an additional permissive policy:

```sql
create policy "x-admin can view all tickets" on app.tickets for
select
  to authenticated using (pg_has_role (current_user, 'x-admin', 'member'));
```

## Assigning roles

```sql
-- one role per user, stored in auth.users, read by the Custom Access Token Hook
update auth.users
set
  raw_app_meta_data = raw_app_meta_data || jsonb_build_object ('role', 'admin')
where
  id = '<user-uuid>';
```

Client-facing equivalent: the `admin-set-user-role` edge function (x-admin
only, validates the role name, calls
`adminClient.auth.admin.updateUserById(userId, { app_metadata: { role } })`).
Never write to `user_metadata` for this — it's user-editable and therefore not
trustworthy for authorization.

## Custom roles

Only when signed-in users need a finer split than "everyone" vs "admins".
Just `CREATE ROLE` — there's no enum to extend first:

```sql
do $$
begin
  if not exists (select 1 from pg_roles where rolname = 'manager') then
    create role "manager" nologin;
  end if;
end;
$$;

grant "manager" to authenticator;
grant authenticated to "manager";

-- then grant only what it adds on top of authenticated, per resource
grant delete on table app.tickets to "manager";
```

New users get no role by default. To auto-assign one on sign-up, add a
`before insert on auth.users` trigger that sets `new.raw_app_meta_data` to
include `{"role": "user"}` (or whichever role you want as the default).

## Rules of thumb

- A resource needs a `select` grant to at least one role, or it's invisible —
  sidebar, dashboards, charts, and reports all derive visibility live from
  `has_table_privilege`/`has_column_privilege` (see `supasheet.get_tables()` /
  `get_views()` / `get_schemas()` / `get_permissions()`).
- Views (reports/widgets/charts) need only `select`. Junction tables: no
  `update` grant. Singletons: no `delete` grant.
- Always reference `supasheet.users(id)` in FKs, never `auth.users(id)`.
- Grant what every signed-in user may do to `authenticated`, and only the
  extras to `x-admin` or a custom role — they inherit `authenticated`'s
  grants. The effective access of a role is its own grants plus
  `authenticated`'s.
- Don't create membership between other roles (`grant "manager" to
  "agent"`, or anything into `x-admin`): `pg_has_role(..., 'member')` checks
  would then pass for the nested role. `authenticated` is the only parent.
- Non-grantable capabilities (audit tab, invite/ban/generate_link/select_all)
  are `pg_has_role(current_user, '<role>', 'member')` checks written directly
  where they're needed — never a lookup table.

## Authoritative sources

- `supabase/migrations/20250523000822_roles.sql` — `x-admin` role creation,
  grants, `has_role`/`whoami`/`custom_access_token`
- `supabase/seed.sql` — commented-out reference scaffold for optional
  `user`/`admin` roles and a default-role-on-sign-up trigger
- `supabase/migrations/99999999999999_meta.sql` — grant-aware discovery
  functions
- `supabase/config.toml` — `[auth.hook.custom_access_token]` registration
- `supabase/demo.sql` — full per-table grant set for a real module
- `supabase/functions/_shared/admin.ts` — `requireRole()`, the edge-function
  equivalent of `pg_has_role`
