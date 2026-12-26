-- AURA7F initial schema (translated from the previous Prisma/SQLite schema)
-- Run once against a fresh Supabase Postgres database.

create extension if not exists "pgcrypto";

-- Enums -----------------------------------------------------------------------

create type public.user_role as enum ('MEMBER', 'CAPTAIN');

create type public.task_status as enum ('PENDING', 'IN_PROGRESS', 'COMPLETED');

-- updated_at helper -----------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- Users -----------------------------------------------------------------------

create table public.users (
  id                uuid primary key default gen_random_uuid(),
  email             text not null unique,
  password_hash     text not null,
  display_name      text not null,
  handle            text not null unique,
  role              public.user_role not null default 'MEMBER',
  bio               text not null default '',
  avatar_url        text not null default '',
  clan_achievements text not null default '',
  discord_username  text not null default '',
  duolingo_username text not null default '',
  current_streak    integer not null default 0,
  streak_kind       text not null default '',
  league            text not null default '',
  league_tier       text not null default '',
  league_updated_at timestamptz,
  domain            text not null default '',
  domain_branch     text not null default '',
  joined_at         timestamptz not null default now(),
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

create trigger users_set_updated_at
  before update on public.users
  for each row execute function public.set_updated_at();

-- Sessions --------------------------------------------------------------------

create table public.sessions (
  id         uuid primary key default gen_random_uuid(),
  token      text not null unique,
  user_id    uuid not null references public.users (id) on delete cascade,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create index sessions_user_id_idx on public.sessions (user_id);

-- Projects --------------------------------------------------------------------

create table public.projects (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references public.users (id) on delete cascade,
  title           text not null,
  description     text not null default '',
  link            text not null default '',
  image_url       text not null default '',
  completion_date timestamptz,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create index projects_user_id_created_at_idx
  on public.projects (user_id, created_at);

create trigger projects_set_updated_at
  before update on public.projects
  for each row execute function public.set_updated_at();

-- Tasks -----------------------------------------------------------------------

create table public.tasks (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.users (id) on delete cascade,
  title       text not null,
  description text not null default '',
  status      public.task_status not null default 'PENDING',
  position    integer not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index tasks_user_id_status_position_idx
  on public.tasks (user_id, status, position);

create trigger tasks_set_updated_at
  before update on public.tasks
  for each row execute function public.set_updated_at();

-- Certificates ----------------------------------------------------------------

create table public.certificates (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references public.users (id) on delete cascade,
  title      text not null,
  issuer     text not null default '',
  issue_date timestamptz,
  file_name  text not null default '',
  file_path  text not null default '',
  file_mime  text not null default '',
  file_size  integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index certificates_user_id_created_at_idx
  on public.certificates (user_id, created_at);

create trigger certificates_set_updated_at
  before update on public.certificates
  for each row execute function public.set_updated_at();

-- Clan events -----------------------------------------------------------------

create table public.clan_events (
  id           uuid primary key default gen_random_uuid(),
  title        text not null,
  description  text not null default '',
  event_date   timestamptz,
  location     text not null default '',
  created_by_id uuid not null references public.users (id) on delete cascade,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create index clan_events_event_date_idx on public.clan_events (event_date);

create trigger clan_events_set_updated_at
  before update on public.clan_events
  for each row execute function public.set_updated_at();

-- Event participations --------------------------------------------------------

create table public.event_participations (
  id            uuid primary key default gen_random_uuid(),
  event_id      uuid not null references public.clan_events (id) on delete cascade,
  user_id       uuid not null references public.users (id) on delete cascade,
  work_summary  text not null default '',
  project_title text not null default '',
  project_link  text not null default '',
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),

  unique (event_id, user_id)
);

create index event_participations_user_id_idx
  on public.event_participations (user_id);

create trigger event_participations_set_updated_at
  before update on public.event_participations
  for each row execute function public.set_updated_at();

-- Row Level Security ----------------------------------------------------------
-- Enabled with no permissive policies (deny by default for anon/authenticated
-- roles). The service_role key bypasses RLS; add per-user policies when you
-- connect the app with the anon key.

alter table public.users enable row level security;
alter table public.sessions enable row level security;
alter table public.projects enable row level security;
alter table public.tasks enable row level security;
alter table public.certificates enable row level security;
alter table public.clan_events enable row level security;
alter table public.event_participations enable row level security;
