-- BeeLert v2: voice monitor tables (4 clan voice channels).
-- Apply AFTER 09_meetings.sql. Safe to re-run.
--
-- Written against the BeeLert v2 codebase (../BeeLert/v2):
--   * features/voiceMonitor/config.js   -> voice_monitor_config (is_active row)
--   * features/voiceMonitor/db.js       -> daily_voice_monitor_sessions
--                                          (upsert on conflict session_id),
--                                          daily_voice_report_logs
--                                          (upsert on conflict report_date)
--   * features/voiceMonitor/scheduler.js -> daily 23:00 IST report embed
--
-- voice_monitor_config is an OPTIONAL override: with no active row, BeeLert
-- falls back to its env/config defaults (.env.example / config.js), which
-- already carry the clan VC ids. Empty strings in a row are ignored by the
-- bot, so a partial override row is safe.

create table if not exists public.voice_monitor_config (
  id                      uuid primary key default gen_random_uuid(),
  is_active               boolean not null default true,
  main_server_id          text not null default '',
  clan_server_id          text not null default '',
  voice_report_server_id  text not null default '',
  report_channel_id       text not null default '',
  cron_schedule           text not null default '0 23 * * *',
  aura_vc_id              text not null default '',
  belmont_vc_id           text not null default '',
  lumina_vc_id            text not null default '',
  shadastria_vc_id        text not null default '',
  created_at              timestamptz not null default now(),
  updated_at              timestamptz not null default now()
);

drop trigger if exists voice_monitor_config_set_updated_at on public.voice_monitor_config;
create trigger voice_monitor_config_set_updated_at
  before update on public.voice_monitor_config
  for each row execute function public.set_updated_at();

-- One row per completed voice session. BeeLert writes the full row when a
-- session closes (join/leave/duration) and upserts on session_id.

create table if not exists public.daily_voice_monitor_sessions (
  id                uuid primary key default gen_random_uuid(),
  session_id        text not null unique,
  discord_user_id   text not null,
  username          text not null default '',
  display_name      text not null default '',
  clan_name         text not null default 'UNKNOWN',
  guild_id          text not null default '',
  channel_id        text not null default '',
  channel_name      text not null default '',
  session_date      date not null,
  join_time         timestamptz,
  leave_time        timestamptz,
  duration_seconds  integer not null default 0,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

create index if not exists voice_sessions_date_idx
  on public.daily_voice_monitor_sessions (session_date);

create index if not exists voice_sessions_user_date_idx
  on public.daily_voice_monitor_sessions (discord_user_id, session_date);

create index if not exists voice_sessions_clan_date_idx
  on public.daily_voice_monitor_sessions (clan_name, session_date);

drop trigger if exists voice_sessions_set_updated_at on public.daily_voice_monitor_sessions;
create trigger voice_sessions_set_updated_at
  before update on public.daily_voice_monitor_sessions
  for each row execute function public.set_updated_at();

-- One row per daily report (pending -> sent | failed). BeeLert upserts on
-- report_date; message_id/sent_at are recorded on a successful send.

create table if not exists public.daily_voice_report_logs (
  id                     uuid primary key default gen_random_uuid(),
  report_date            date not null unique,
  total_sessions         integer not null default 0,
  active_members         integer not null default 0,
  total_duration_seconds bigint not null default 0,
  status                 text not null default 'pending'
                           check (status in ('pending', 'sent', 'failed')),
  message_id             text,
  sent_at                timestamptz,
  created_at             timestamptz not null default now(),
  updated_at             timestamptz not null default now()
);

drop trigger if exists voice_report_logs_set_updated_at on public.daily_voice_report_logs;
create trigger voice_report_logs_set_updated_at
  before update on public.daily_voice_report_logs
  for each row execute function public.set_updated_at();

-- Grants + RLS -----------------------------------------------------------------
-- Same bot-access pattern as 07: BeeLert uses the publishable (anon) key.

grant select, insert, update, delete on public.voice_monitor_config to anon, authenticated;
grant select, insert, update, delete on public.daily_voice_monitor_sessions to anon, authenticated;
grant select, insert, update, delete on public.daily_voice_report_logs to anon, authenticated;

alter table public.voice_monitor_config enable row level security;
alter table public.daily_voice_monitor_sessions enable row level security;
alter table public.daily_voice_report_logs enable row level security;

drop policy if exists voice_monitor_config_bot_all on public.voice_monitor_config;
create policy voice_monitor_config_bot_all
  on public.voice_monitor_config for all to anon, authenticated
  using (true) with check (true);

drop policy if exists voice_sessions_bot_all on public.daily_voice_monitor_sessions;
create policy voice_sessions_bot_all
  on public.daily_voice_monitor_sessions for all to anon, authenticated
  using (true) with check (true);

drop policy if exists voice_report_logs_bot_all on public.daily_voice_report_logs;
create policy voice_report_logs_bot_all
  on public.daily_voice_report_logs for all to anon, authenticated
  using (true) with check (true);
