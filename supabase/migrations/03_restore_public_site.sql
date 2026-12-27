-- AURA7F restored public site
-- Apply AFTER 01_init.sql and 02_public_read_access.sql
-- Run this in Supabase Dashboard -> SQL Editor (or `supabase db push`).
--
-- IMPORTANT: replace the captain email below if CAPTAIN_EMAIL in .env changes.
-- Captain login itself is Supabase Auth: create the captain user in
-- Dashboard -> Authentication -> Users with the same email/password as .env.

-- Join applications -----------------------------------------------------------

create table if not exists public.applications (
  id             uuid primary key default gen_random_uuid(),
  display_name   text not null,
  email          text not null,
  discord_handle text not null default '',
  favorite_games text not null,
  experience     text not null,
  why_join       text not null,
  availability   text not null default '',
  status         text not null default 'PENDING',
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create trigger applications_set_updated_at
  before update on public.applications
  for each row execute function public.set_updated_at();

-- Contact messages ------------------------------------------------------------

create table if not exists public.contact_messages (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  email      text not null,
  subject    text not null,
  message    text not null,
  status     text not null default 'NEW',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger contact_messages_set_updated_at
  before update on public.contact_messages
  for each row execute function public.set_updated_at();

-- Grants ----------------------------------------------------------------------

grant insert on public.applications to anon, authenticated;
grant select, update on public.applications to authenticated;

grant insert on public.contact_messages to anon, authenticated;
grant select, update on public.contact_messages to authenticated;

grant insert, update, delete on public.clan_events to authenticated;
grant insert, update, delete on public.event_participations to authenticated;
grant select (id, email, display_name, handle, role) on public.users to authenticated;

-- RLS -------------------------------------------------------------------------

alter table public.applications enable row level security;
alter table public.contact_messages enable row level security;
alter table public.clan_events enable row level security;
alter table public.event_participations enable row level security;
alter table public.users enable row level security;

drop policy if exists applications_public_insert on public.applications;
create policy applications_public_insert
  on public.applications for insert to anon, authenticated
  with check (true);

-- NOTE: Postgres allows ONE command per policy (FOR SELECT, UPDATE is a
-- syntax error), so SELECT and UPDATE are separate permissive policies.
drop policy if exists applications_captain_update on public.applications;
drop policy if exists applications_captain_read on public.applications;
create policy applications_captain_read
  on public.applications for select to authenticated
  using (lower(auth.jwt() ->> 'email') = lower('ggobikak@gmail.com'));
create policy applications_captain_update
  on public.applications for update to authenticated
  using (lower(auth.jwt() ->> 'email') = lower('ggobikak@gmail.com'))
  with check (lower(auth.jwt() ->> 'email') = lower('ggobikak@gmail.com'));

drop policy if exists contact_public_insert on public.contact_messages;
create policy contact_public_insert
  on public.contact_messages for insert to anon, authenticated
  with check (true);

drop policy if exists contact_captain_update on public.contact_messages;
drop policy if exists contact_captain_read on public.contact_messages;
create policy contact_captain_read
  on public.contact_messages for select to authenticated
  using (lower(auth.jwt() ->> 'email') = lower('ggobikak@gmail.com'));
create policy contact_captain_update
  on public.contact_messages for update to authenticated
  using (lower(auth.jwt() ->> 'email') = lower('ggobikak@gmail.com'))
  with check (lower(auth.jwt() ->> 'email') = lower('ggobikak@gmail.com'));

-- Captain-only writes for clan events + participations -------------------------

drop policy if exists clan_events_captain_write on public.clan_events;
create policy clan_events_captain_write
  on public.clan_events for all to authenticated
  using (lower(auth.jwt() ->> 'email') = lower('ggobikak@gmail.com'))
  with check (lower(auth.jwt() ->> 'email') = lower('ggobikak@gmail.com'));

drop policy if exists participations_captain_write on public.event_participations;
create policy participations_captain_write
  on public.event_participations for all to authenticated
  using (lower(auth.jwt() ->> 'email') = lower('ggobikak@gmail.com'))
  with check (lower(auth.jwt() ->> 'email') = lower('ggobikak@gmail.com'));

drop policy if exists users_captain_read on public.users;
create policy users_captain_read
  on public.users for select to authenticated
  using (lower(auth.jwt() ->> 'email') = lower('ggobikak@gmail.com'));
