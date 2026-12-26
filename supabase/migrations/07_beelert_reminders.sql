-- BeeLert v2: personal daily reminders + progress reminder tables.
-- Apply AFTER 06_roadmap_progress.sql, in order, via the Supabase SQL Editor
-- (or `supabase db push`). Safe to re-run: tables are created IF NOT EXISTS
-- and policies/triggers are dropped + recreated.
--
-- Written against the BeeLert v2 codebase (../BeeLert/v2) — column names and
-- unique constraints match exactly what its queries use:
--   * features/personalReminders.js  -> daily_reminders
--   * features/progressReminder/*    -> progress_reminder_config,
--                                       progress_updates, progress_reminder_logs
--
-- NOTE on times: `time` columns are TEXT in "HH:MM" format, not Postgres
-- `time`. BeeLert compares/ stores the raw "HH:MM" string; a `time` column
-- comes back from PostgREST as "HH:MM:SS" and would never match.
--
-- NOTE on daily_reminders.user_id: this is the user's DISCORD user id
-- (text), not public.users.id (uuid). BeeLert upserts on conflict (user_id).

-- Daily (personal) DM reminders ----------------------------------------------

create table if not exists public.daily_reminders (
  id            uuid primary key default gen_random_uuid(),
  user_id       text not null unique,
  time          text not null check (time ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  custom_message text,
  is_active     boolean not null default true,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

comment on column public.daily_reminders.user_id is
  'Discord user id (text). One daily reminder per user; upserted by BeeLert on this column.';

drop trigger if exists daily_reminders_set_updated_at on public.daily_reminders;
create trigger daily_reminders_set_updated_at
  before update on public.daily_reminders
  for each row execute function public.set_updated_at();

-- Progress reminder config (one row per tracked community <-> clan pair) -----

create table if not exists public.progress_reminder_config (
  id                            uuid primary key default gen_random_uuid(),
  is_active                     boolean not null default true,
  community_server_id           text not null default '',
  community_progress_channel_id text not null,
  clan_server_id                text not null default '',
  clan_reminder_channel_id      text not null default '',
  tracked_members               text[] not null default '{}'::text[],
  first_reminder_time           text not null default '21:00'
                                  check (first_reminder_time ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  second_reminder_time          text not null default '23:00'
                                  check (second_reminder_time ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  inactive_alert_time           text not null default '10:00'
                                  check (inactive_alert_time ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  created_at                    timestamptz not null default now(),
  updated_at                    timestamptz not null default now()
);

create index if not exists progress_reminder_config_active_idx
  on public.progress_reminder_config (is_active);

drop trigger if exists progress_reminder_config_set_updated_at on public.progress_reminder_config;
create trigger progress_reminder_config_set_updated_at
  before update on public.progress_reminder_config
  for each row execute function public.set_updated_at();

-- Progress reminder: who has posted today ------------------------------------
-- BeeLert upserts on conflict (discord_user_id, update_date, channel_id).
-- Post content is NOT stored, only the fact that the user posted.

create table if not exists public.progress_updates (
  id              uuid primary key default gen_random_uuid(),
  discord_user_id text not null,
  update_date     date not null,
  channel_id      text not null,
  created_at      timestamptz not null default now(),

  unique (discord_user_id, update_date, channel_id)
);

create index if not exists progress_updates_date_idx
  on public.progress_updates (update_date);

create index if not exists progress_updates_user_date_idx
  on public.progress_updates (discord_user_id, update_date);

-- Progress reminder: reminder send log (dedup) --------------------------------

create table if not exists public.progress_reminder_logs (
  id                            uuid primary key default gen_random_uuid(),
  community_progress_channel_id text not null,
  discord_user_id               text not null,
  reminder_type                 text not null
                                  check (reminder_type in ('first', 'second', 'inactive')),
  reminder_date                 date not null,
  progress_submitted            boolean not null default false,
  reminder_sent                 boolean not null default true,
  created_at                    timestamptz not null default now(),

  unique (community_progress_channel_id, discord_user_id, reminder_type, reminder_date)
);

create index if not exists progress_reminder_logs_date_idx
  on public.progress_reminder_logs (reminder_date);

create index if not exists progress_reminder_logs_user_date_idx
  on public.progress_reminder_logs (discord_user_id, reminder_date);

-- Grants + RLS -----------------------------------------------------------------
-- BeeLert v2 talks to this DB with the publishable (anon) key, so these
-- operational tables grant anon/authenticated full access under RLS.
-- Tightening path: run the bot with the secret/service key, then revoke the
-- anon writes and keep only the captain policies (same pattern as 03).

grant select, insert, update, delete on public.daily_reminders to anon, authenticated;
grant select, insert, update, delete on public.progress_reminder_config to anon, authenticated;
grant select, insert, update, delete on public.progress_updates to anon, authenticated;
grant select, insert, update, delete on public.progress_reminder_logs to anon, authenticated;

alter table public.daily_reminders enable row level security;
alter table public.progress_reminder_config enable row level security;
alter table public.progress_updates enable row level security;
alter table public.progress_reminder_logs enable row level security;

drop policy if exists daily_reminders_bot_all on public.daily_reminders;
create policy daily_reminders_bot_all
  on public.daily_reminders for all to anon, authenticated
  using (true) with check (true);

drop policy if exists progress_config_bot_all on public.progress_reminder_config;
create policy progress_config_bot_all
  on public.progress_reminder_config for all to anon, authenticated
  using (true) with check (true);

drop policy if exists progress_updates_bot_all on public.progress_updates;
create policy progress_updates_bot_all
  on public.progress_updates for all to anon, authenticated
  using (true) with check (true);

drop policy if exists progress_logs_bot_all on public.progress_reminder_logs;
create policy progress_logs_bot_all
  on public.progress_reminder_logs for all to anon, authenticated
  using (true) with check (true);
