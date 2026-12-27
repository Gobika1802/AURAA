-- Four roles on public.users.role:
--   CAPTAIN  clan captain — all access (create/edit/delete everything,
--            manage events/festivals/applications/users).
--   BASHER   core AURA7F clan member — personal dashboard (own projects /
--            tasks / certificates / roadmap), listed on /members, and can
--            register for events. (Existing MEMBER rows are converted to
--            BASHER below: until now MEMBER meant "core clan member with
--            a dashboard", so nobody loses access in the rename.)
--   MEMBER   partner/external clan member — login + event registration
--            only (own event_participations row). No personal dashboard,
--            not listed on /members. `origin_clan` records their clan.
--   GUEST    default for every new sign-up — private personal workspace
--            (own projects / tasks / certificates / roadmap), not listed
--            on /members, cannot register for events.
--
-- Apply AFTER 13_add_basher_guest_role_values.sql (which must be run and
-- COMMITTED first, on its own — Postgres forbids using a new enum value in
-- the same transaction that adds it, SQLSTATE 55P04) and after
-- 12_captain_role_based_access.sql, in the Supabase SQL Editor (or
-- `supabase db push`), BEFORE deploying the role-based app code.
-- Safe to re-run, including after a failed/partial earlier attempt:
-- every statement below is idempotent, and the enum values are only added
-- by file 13.
--
-- Promote/demote afterwards (Captain, SQL Editor or /admin/users):
--   update public.users set role = 'BASHER' where lower(email) = lower('core@example.com');
--   update public.users set role = 'MEMBER' where lower(email) = lower('partner@example.com');
--   update public.users set role = 'GUEST'  where lower(email) = lower('casual@example.com');
--   update public.users set role = 'CAPTAIN' where lower(email) = lower('captain@example.com');
-- Non-captains can never change a role themselves (see guard trigger below).

-- (Enum values BASHER/GUEST are added by 13_add_basher_guest_role_values.sql.)

-- New sign-ups default to GUEST; CAPTAIN/BASHER/MEMBER are granted by the
-- captain afterwards, never chosen at sign-up.
alter table public.users alter column role drop default;
alter table public.users alter column role set default 'GUEST';

-- Existing rows: MEMBER used to mean core clan member (with dashboard),
-- so convert them to BASHER to keep their current access unchanged.
update public.users set role = 'BASHER' where role = 'MEMBER';

-- MEMBER's home clan (only meaningful when role = 'MEMBER').
alter table public.users
  add column if not exists origin_clan text not null default '';

comment on column public.users.origin_clan is
  'Home/partner clan name for role = MEMBER (external members). Empty otherwise.';

grant select (origin_clan) on public.users to anon, authenticated;

-- Role helpers (SECURITY DEFINER so policies on public.users itself can use
-- them without RLS recursion, same pattern as is_captain() in migration 12) -

create or replace function public.current_user_role()
returns public.user_role
language sql
stable
security definer
set search_path = public
as $$
  select u.role
  from public.users u
  where lower(u.email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  limit 1;
$$;

comment on function public.current_user_role() is
  'Role of the signed-in user (matched by JWT email), or null when signed out / no profile row yet.';

create or replace function public.has_dashboard_access()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(public.current_user_role() in ('CAPTAIN', 'BASHER', 'GUEST'), false);
$$;

comment on function public.has_dashboard_access() is
  'True for CAPTAIN/BASHER/GUEST: own projects/tasks/certificates/roadmap. MEMBER (external) has no dashboard.';

create or replace function public.can_register_for_events()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(public.current_user_role() in ('CAPTAIN', 'BASHER', 'MEMBER'), false);
$$;

comment on function public.can_register_for_events() is
  'True for CAPTAIN/BASHER/MEMBER: may insert/update/delete their own event_participations row. GUEST may not.';

-- Role-change guard ------------------------------------------------------------
-- Closes the self-promotion hole: an authenticated user could previously
-- UPDATE their own row to role='CAPTAIN' (users_update_own in 05) or INSERT
-- a row with any role at sign-up (users_insert_own in 04).
--  - INSERT via the API always lands as GUEST unless the caller is captain.
--  - UPDATE of role by a non-captain via the API is rejected outright.
-- Direct SQL (SQL Editor / service_role, where auth.jwt() is null) is trusted
-- and passes through, which is how the captain bootstraps roles in the DB.

create or replace function public.guard_user_role()
returns trigger
language plpgsql
as $$
begin
  if tg_op = 'INSERT' then
    if auth.jwt() is not null and not public.is_captain() then
      new.role := 'GUEST';
    end if;
    return new;
  end if;
  if tg_op = 'UPDATE' and new.role is distinct from old.role then
    if auth.jwt() is not null and not public.is_captain() then
      raise exception 'Only the Captain can change user roles';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists users_guard_role on public.users;
create trigger users_guard_role
  before insert or update of role on public.users
  for each row execute function public.guard_user_role();

-- Captain can update any user row (needed by /admin/users role changes;
-- the guard trigger above still applies, and passes for captains).

drop policy if exists users_captain_update on public.users;
create policy users_captain_update
  on public.users for update to authenticated
  using (public.is_captain())
  with check (public.is_captain());

-- Captain can delete a profile row from /admin/users. Note this cascades to
-- their projects/tasks/participations but does NOT delete the Supabase Auth
-- login — the person gets a fresh GUEST row on next login.
drop policy if exists users_captain_delete on public.users;
create policy users_captain_delete
  on public.users for delete to authenticated
  using (public.is_captain());

-- Personal dashboard tables ----------------------------------------------------
-- Owner access now requires a dashboard role (CAPTAIN/BASHER/GUEST).
-- MEMBER (external) is denied here; GUEST keeps own rows (private workspace).
-- Captain additionally gets full access to every row.

drop policy if exists projects_own_all on public.projects;
create policy projects_own_all
  on public.projects for all to authenticated
  using (
    user_id in (select id from public.users where lower(email) = lower(auth.jwt() ->> 'email'))
    and public.has_dashboard_access()
  )
  with check (
    user_id in (select id from public.users where lower(email) = lower(auth.jwt() ->> 'email'))
    and public.has_dashboard_access()
  );
drop policy if exists projects_captain_all on public.projects;
create policy projects_captain_all
  on public.projects for all to authenticated
  using (public.is_captain())
  with check (public.is_captain());

drop policy if exists tasks_own_all on public.tasks;
create policy tasks_own_all
  on public.tasks for all to authenticated
  using (
    user_id in (select id from public.users where lower(email) = lower(auth.jwt() ->> 'email'))
    and public.has_dashboard_access()
  )
  with check (
    user_id in (select id from public.users where lower(email) = lower(auth.jwt() ->> 'email'))
    and public.has_dashboard_access()
  );
drop policy if exists tasks_captain_all on public.tasks;
create policy tasks_captain_all
  on public.tasks for all to authenticated
  using (public.is_captain())
  with check (public.is_captain());

drop policy if exists certificates_own_all on public.certificates;
create policy certificates_own_all
  on public.certificates for all to authenticated
  using (
    user_id in (select id from public.users where lower(email) = lower(auth.jwt() ->> 'email'))
    and public.has_dashboard_access()
  )
  with check (
    user_id in (select id from public.users where lower(email) = lower(auth.jwt() ->> 'email'))
    and public.has_dashboard_access()
  );
drop policy if exists certificates_captain_all on public.certificates;
create policy certificates_captain_all
  on public.certificates for all to authenticated
  using (public.is_captain())
  with check (public.is_captain());

-- Event self-registration ------------------------------------------------------
-- CAPTAIN keeps full write (participations_captain_write in 12).
-- CAPTAIN/BASHER/MEMBER may manage their OWN participation row (register,
-- fill in project/work, unregister). GUEST has no policy here -> denied.

drop policy if exists participations_self_insert on public.event_participations;
create policy participations_self_insert
  on public.event_participations for insert to authenticated
  with check (
    user_id in (select id from public.users where lower(email) = lower(auth.jwt() ->> 'email'))
    and public.can_register_for_events()
  );

drop policy if exists participations_self_update on public.event_participations;
create policy participations_self_update
  on public.event_participations for update to authenticated
  using (
    user_id in (select id from public.users where lower(email) = lower(auth.jwt() ->> 'email'))
    and public.can_register_for_events()
  )
  with check (
    user_id in (select id from public.users where lower(email) = lower(auth.jwt() ->> 'email'))
    and public.can_register_for_events()
  );

drop policy if exists participations_self_delete on public.event_participations;
create policy participations_self_delete
  on public.event_participations for delete to authenticated
  using (
    user_id in (select id from public.users where lower(email) = lower(auth.jwt() ->> 'email'))
    and public.can_register_for_events()
  );
