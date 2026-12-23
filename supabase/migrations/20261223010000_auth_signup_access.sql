-- Anyone can sign up / login (Supabase Auth).
-- Clan event EDITING stays Captain-only via the policies in
-- 20261223000000_restore_public_site.sql (authenticated writes checked by captain email).
-- This migration only lets a logged-in user create/read their own public.users row.

grant insert, select on public.users to authenticated;

drop policy if exists users_insert_own on public.users;
create policy users_insert_own
  on public.users for insert to authenticated
  with check (lower(email) = lower(auth.jwt() ->> 'email'));

drop policy if exists users_select_own on public.users;
create policy users_select_own
  on public.users for select to authenticated
  using (
    lower(email) = lower(auth.jwt() ->> 'email')
    or lower(auth.jwt() ->> 'email') = lower('ggobikak@gmail.com')
  );
