-- Captain is decided by the DB alone: public.users.role = 'CAPTAIN'.
-- No env/config (CAPTAIN_EMAIL etc.) is involved anymore, and the old
-- hardcoded captain-email RLS predicates (migrations 03/04/08) are replaced
-- by the is_captain() helper below.
--
-- Apply AFTER 11_seed_festivals.sql, in the Supabase SQL Editor, BEFORE
-- deploying the role-based app code (AdminGuard etc. read users.role).
-- Safe to re-run.
--
-- Grant/revoke captains afterwards with:
--   update public.users set role = 'CAPTAIN' where lower(email) = lower('you@example.com');
--   update public.users set role = 'MEMBER'  where lower(email) = lower('you@example.com');

-- Bootstrap: the existing captain (the email hardcoded by migrations 03/04/08)
-- gets the CAPTAIN role so the role-based app + policies below recognize them.
update public.users
set role = 'CAPTAIN'
where lower(email) = lower('ggobikak@gmail.com');

-- Public members pages may show the role badge (anon currently only has
-- display_name/handle column grants from migration 02).
grant select (role) on public.users to anon, authenticated;

-- Captain check for RLS. SECURITY DEFINER so policies on public.users itself
-- (users_captain_read / users_select_own) can use it without RLS recursion.
-- Captaincy is matched by email because public.users.id is not the auth uid
-- (rows are created by email in ensureProfile / sign-up).
create or replace function public.is_captain()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.users u
    where lower(u.email) = lower(coalesce(auth.jwt() ->> 'email', ''))
      and u.role = 'CAPTAIN'
  );
$$;

comment on function public.is_captain() is
  'True when the signed-in user has public.users.role = ''CAPTAIN''. Single source of captaincy for RLS.';

-- Captain policies (same intent/tables/roles as migrations 03/04/08,
-- predicate swapped from hardcoded email to public.is_captain()) -----------

-- NOTE: Postgres allows ONE command per policy (FOR SELECT, UPDATE is a
-- syntax error), so the old combined policies from migration 03 are split
-- into separate SELECT and UPDATE permissive policies here.
drop policy if exists applications_captain_update on public.applications;
drop policy if exists applications_captain_read on public.applications;
create policy applications_captain_read
  on public.applications for select to authenticated
  using (public.is_captain());
create policy applications_captain_update
  on public.applications for update to authenticated
  using (public.is_captain())
  with check (public.is_captain());

drop policy if exists contact_captain_update on public.contact_messages;
drop policy if exists contact_captain_read on public.contact_messages;
create policy contact_captain_read
  on public.contact_messages for select to authenticated
  using (public.is_captain());
create policy contact_captain_update
  on public.contact_messages for update to authenticated
  using (public.is_captain())
  with check (public.is_captain());

drop policy if exists clan_events_captain_write on public.clan_events;
create policy clan_events_captain_write
  on public.clan_events for all to authenticated
  using (public.is_captain())
  with check (public.is_captain());

drop policy if exists participations_captain_write on public.event_participations;
create policy participations_captain_write
  on public.event_participations for all to authenticated
  using (public.is_captain())
  with check (public.is_captain());

drop policy if exists users_captain_read on public.users;
create policy users_captain_read
  on public.users for select to authenticated
  using (public.is_captain());

drop policy if exists users_select_own on public.users;
create policy users_select_own
  on public.users for select to authenticated
  using (
    lower(email) = lower(auth.jwt() ->> 'email')
    or public.is_captain()
  );

drop policy if exists festivals_captain_write on public.festivals;
create policy festivals_captain_write
  on public.festivals for all to authenticated
  using (public.is_captain())
  with check (public.is_captain());
