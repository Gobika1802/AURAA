-- Public read access for the Clan Events page (publishable/anon key).
-- Apply this after 20261222175550_init.sql.

grant select on public.clan_events to anon, authenticated;
grant select on public.event_participations to anon, authenticated;

-- Only display_name/handle are exposed from users; password_hash etc. stay private.
grant select (display_name, handle) on public.users to anon, authenticated;

alter table public.clan_events enable row level security;
alter table public.event_participations enable row level security;
alter table public.users enable row level security;

drop policy if exists clan_events_public_read on public.clan_events;
create policy clan_events_public_read
  on public.clan_events
  for select
  to anon, authenticated
  using (true);

drop policy if exists event_participations_public_read on public.event_participations;
create policy event_participations_public_read
  on public.event_participations
  for select
  to anon, authenticated
  using (true);

drop policy if exists users_public_read on public.users;
create policy users_public_read
  on public.users
  for select
  to anon, authenticated
  using (true);
