-- Logged-in member dashboard: owner-scoped access to projects / tasks / certificates.
-- Apply AFTER 20261222175550_init.sql, 20261222185404_public_read_access.sql,
-- 20261223000000_restore_public_site.sql and 20261223010000_auth_signup_access.sql.
-- Clan event EDITING stays captain-only (policy in 20261223000000...sql).
-- Ownership = public.users row whose email matches the Supabase Auth user's email.

grant select, insert, update, delete on public.projects to authenticated;
grant select, insert, update, delete on public.tasks to authenticated;
grant select, insert, update, delete on public.certificates to authenticated;
grant select, update on public.users to authenticated;

alter table public.projects enable row level security;
alter table public.tasks enable row level security;
alter table public.certificates enable row level security;

drop policy if exists projects_own_all on public.projects;
create policy projects_own_all
  on public.projects for all to authenticated
  using (user_id in (select id from public.users where lower(email) = lower(auth.jwt() ->> 'email')))
  with check (user_id in (select id from public.users where lower(email) = lower(auth.jwt() ->> 'email')));

drop policy if exists tasks_own_all on public.tasks;
create policy tasks_own_all
  on public.tasks for all to authenticated
  using (user_id in (select id from public.users where lower(email) = lower(auth.jwt() ->> 'email')))
  with check (user_id in (select id from public.users where lower(email) = lower(auth.jwt() ->> 'email')));

drop policy if exists certificates_own_all on public.certificates;
create policy certificates_own_all
  on public.certificates for all to authenticated
  using (user_id in (select id from public.users where lower(email) = lower(auth.jwt() ->> 'email')))
  with check (user_id in (select id from public.users where lower(email) = lower(auth.jwt() ->> 'email')));

-- Profile updates are owner-only.
drop policy if exists users_update_own on public.users;
create policy users_update_own
  on public.users for update to authenticated
  using (lower(email) = lower(auth.jwt() ->> 'email'))
  with check (lower(email) = lower(auth.jwt() ->> 'email'));

-- Private certificate file storage (bucket 'certificates', not public).
insert into storage.buckets (id, name, public)
values ('certificates', 'certificates', false)
on conflict (id) do nothing;

drop policy if exists certificates_insert_own on storage.objects;
create policy certificates_insert_own
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'certificates'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists certificates_select_own on storage.objects;
create policy certificates_select_own
  on storage.objects for select to authenticated
  using (
    bucket_id = 'certificates'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists certificates_delete_own on storage.objects;
create policy certificates_delete_own
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'certificates'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists certificates_update_own on storage.objects;
create policy certificates_update_own
  on storage.objects for update to authenticated
  using (
    bucket_id = 'certificates'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'certificates'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
