---
name: supasheet/roles-permissions
description: >-
  Managing roles and permissions: the built-in anon/authenticated/x-admin
  roles (enough for most projects), the grant matrix, when to add custom
  roles, the Custom Access Token Hook, and pg_has_role checks for
  capabilities that aren't a real Postgres privilege.
type: sub-skill
requires:
  - supasheet
---

# Roles & Permissions

Authorization is DB-backed, but there is **no permissions table**. Roles are
real `CREATE ROLE ... nologin` Postgres roles; access is real `GRANT`s.
`auth.users.raw_app_meta_data->>'role'` holds one role name per user, copied
into the JWT's top-level `role` claim by `supasheet.custom_access_token()` —
PostgREST reads that claim and does `SET ROLE` for the request, so
`current_user` during any query/RLS check _is_ the caller's active role. This
is deliberate: deriving the active role from the JWT is exactly the intended
mechanism here (unlike a typical Supabase RLS setup where `auth.jwt() ->>
'role'` is a smell — here it's what the whole model rests on).

## The roles you already have

Most projects need **no new roles**. Three roles exist on every Supasheet
install and cover the common cases:

| Role            | Comes from          | Who runs as it                                                          | Use it for                                                       |
| --------------- | ------------------- | ----------------------------------------------------------------------- | ---------------------------------------------------------------- |
| `anon`          | Supabase (built in) | requests with no signed-in user                                         | intentionally public data only                                   |
| `authenticated` | Supabase (built in) | every signed-in user — a user with no assigned role runs as exactly this | what every signed-in user may do (the default target for grants) |
| `x-admin`       | Supasheet base migration | users assigned `x-admin` (always keep at least one)                | admin-only operations (delete, settings, user management)        |

`x-admin` (and every custom role) is created with `grant authenticated to
"<role>"`, so it **inherits every grant made to `authenticated`**. Grant the
common access once to `authenticated`, then grant `x-admin` only the extras:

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

Always `revoke all` first — grants are additive, and Supabase's default
privileges hand `anon`/`authenticated` broad access to new objects.

> **Sign-ups are off by default.** A grant to `authenticated` reaches anyone
> who can sign in, so Supasheet ships with public sign-ups disabled
> (`enable_signup = false` in `supabase/config.toml`; the managed installer
> disables them too): users are created or invited by an x-admin. Turning
> sign-ups on is the project owner's call — never do it as a side effect. If
> a project enables them, everyone who registers gets `authenticated`'s
> grants; use a custom role for data self-registered accounts must not see.

## Seeding matrix (grant edition)

| Resource kind            | authenticated                                 | x-admin (extras)                 |
| ------------------------ | --------------------------------------------- | -------------------------------- |
| Table                    | select, insert, update                        | delete                           |
| Junction table           | select, insert, delete                        | —                                |
| Singleton                | select (update if end-users may edit)         | insert, update                   |
| Widget/chart/report view | select                                        | —                                |
| Replica users view       | select                                        | —                                |
| Row action / form (fn)   | execute (`revoke ... from public` first)      | execute only, if admin-only      |
| Admin-only resource      | —                                             | select, insert, update, delete   |

A resource with no `select` grant to any role is invisible — the sidebar,
dashboards, charts, and reports all derive visibility live from
`has_table_privilege`/`has_column_privilege` for `current_user` (see
`supasheet.get_tables()`/`get_views()`/`get_schemas()`/`get_permissions()` in
`99999999999999_meta.sql`); inherited grants count.

## Custom roles — only when you need finer distribution

Create a role only when signed-in users must be split further than "everyone"
vs "admins" — e.g. `manager` may approve but `agent` may not, or some
registered users must see nothing at all. `supabase/seed.sql` has a
commented-out `user`/`admin` scaffold (plus a trigger that assigns `user` on
sign-up) if you want those as a starting point.

```sql
-- custom role: NOLOGIN like anon/authenticated, no enum to extend first
do $$
begin
  if not exists (select 1 from pg_roles where rolname = 'manager') then
    create role "manager" nologin;
  end if;
end;
$$;

grant "manager" to authenticator; -- lets PostgREST SET ROLE into it
grant authenticated to "manager"; -- inherits authenticated's grants and `to authenticated` policies

-- then grant only what it adds on top of authenticated
grant delete on table app.tickets to "manager";
```

Don't nest custom roles inside each other (`grant "manager" to "agent"`) or
inside `x-admin` — every `pg_has_role(current_user, 'x-admin', 'member')`
check would then pass for the nested role. Inheriting from `authenticated` is
the only membership chain.

Assigning a user to a role: `update auth.users set raw_app_meta_data =
raw_app_meta_data || jsonb_build_object('role', 'manager') where id =
'<user-uuid>';` (or the `admin-set-user-role` edge function, x-admin only).
Removing the key returns the user to plain `authenticated`. **Takes effect on
next login/token refresh only** — an already-issued JWT keeps its old role
claim until it's refreshed.

## Capabilities that aren't a real grant

The per-record Audit tab, comments, and user-management actions
(invite/ban/generate_link/select_all) have no native Postgres privilege to
grant. These are written as a direct `pg_has_role(current_user, '<role>',
'member')` check at the point of use — an RLS policy, a discovery function, or
an edge function — not a lookup table:

```sql
-- audit_logs "view all" override
create policy "x-admin can view all audit logs" on supasheet.audit_logs for
select
  to authenticated using (pg_has_role (current_user, 'x-admin', 'member'));
```

Comments are the one exception: commenting on a record requires `select` on
the underlying resource (native grant).

`supasheet.has_role(requested_role text)` wraps `pg_has_role(current_user,
requested_role, 'member')` — use it from RLS/RPCs; the client-side
equivalent is the `useHasRole(role)` hook (backed by the same RPC), for gating
UI elements tied to one of these non-grantable capabilities.

## How it all connects

- Grants (`grant select on ...`) decide who can attempt an operation at the
  SQL level.
- RLS decides row visibility — usually `using (true)` (grants already did the
  real gating) or an ownership check, plus `pg_has_role(...)` for admin-style
  row overrides.
- `supasheet.get_schemas()/get_tables()/get_views()/get_permissions()` build
  the UI nav and the `useHasPermission()` hook's data straight from grants —
  no seeding step, no missing row to remember.

Deep-dive (the Custom Access Token Hook, `custom_access_token()` internals,
`whoami()`, user-management edge functions): `references/rbac.md`.
