-- BeeLert v2: meeting schedules + attendance sessions.
-- Apply AFTER 08_birthday_festivals.sql. Safe to re-run.
--
-- Today BeeLert meetings (features/meetings.js) are IN-MEMORY only: Discord
-- scheduled voice events are the restart source of truth, and attendance is
-- tracked per meeting in RAM. This migration creates the persistence shape
-- for that feature so it can be wired up next without another schema change:
--   * meetings                     one row per scheduled meeting
--   * meeting_attendance_sessions  one row per member join/leave session
--
-- Column mapping from BeeLert's meeting record:
--   title, voice_channel_id/name, creator_discord_user_id (creatorId),
--   guild_id, discord_event_id, confirmation_message_id/channel_id,
--   scheduled_start_at/scheduled_end_at (startAt/endAt),
--   status: scheduled -> active -> (extended) -> completed | cancelled.
--
-- creator_user_id optionally links the meeting to an Auraa public.users row
-- (same person) when the portal creates it; BeeLert-created meetings leave
-- it null and are identified by creator_discord_user_id.

create table if not exists public.meetings (
  id                        uuid primary key default gen_random_uuid(),
  title                     text not null,
  description               text not null default '',
  guild_id                  text,
  voice_channel_id          text not null,
  voice_channel_name        text not null default '',
  creator_discord_user_id   text,
  creator_user_id           uuid references public.users (id) on delete set null,
  discord_event_id          text unique,
  confirmation_message_id   text,
  confirmation_channel_id   text,
  schedule_channel_id       text,
  scheduled_start_at        timestamptz not null,
  scheduled_end_at          timestamptz not null
                              check (scheduled_end_at > scheduled_start_at),
  started_at                timestamptz,
  ended_at                  timestamptz,
  cancelled_at              timestamptz,
  status                    text not null default 'scheduled'
                              check (status in ('scheduled', 'active', 'extended', 'completed', 'cancelled')),
  created_at                timestamptz not null default now(),
  updated_at                timestamptz not null default now()
);

create index if not exists meetings_status_start_idx
  on public.meetings (status, scheduled_start_at);

create index if not exists meetings_creator_discord_idx
  on public.meetings (creator_discord_user_id);

create index if not exists meetings_guild_start_idx
  on public.meetings (guild_id, scheduled_start_at);

drop trigger if exists meetings_set_updated_at on public.meetings;
create trigger meetings_set_updated_at
  before update on public.meetings
  for each row execute function public.set_updated_at();

-- Attendance: one row per continuous stay in the meeting voice channel.
-- duration_seconds is filled in when the member leaves (left_at set);
-- attendance % is derived by summing a member's sessions per meeting.

create table if not exists public.meeting_attendance_sessions (
  id                uuid primary key default gen_random_uuid(),
  meeting_id        uuid not null references public.meetings (id) on delete cascade,
  discord_user_id   text not null,
  username          text not null default '',
  display_name      text not null default '',
  joined_at         timestamptz not null,
  left_at           timestamptz,
  duration_seconds  integer,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

create index if not exists meeting_attendance_meeting_idx
  on public.meeting_attendance_sessions (meeting_id);

create index if not exists meeting_attendance_meeting_user_idx
  on public.meeting_attendance_sessions (meeting_id, discord_user_id);

create index if not exists meeting_attendance_joined_idx
  on public.meeting_attendance_sessions (joined_at);

drop trigger if exists meeting_attendance_set_updated_at on public.meeting_attendance_sessions;
create trigger meeting_attendance_set_updated_at
  before update on public.meeting_attendance_sessions
  for each row execute function public.set_updated_at();

-- Grants + RLS -----------------------------------------------------------------
-- Same bot-access pattern as 07: BeeLert uses the publishable (anon) key.
-- The Auraa portal reads scheduled meetings through the same select policy.

grant select, insert, update, delete on public.meetings to anon, authenticated;
grant select, insert, update, delete on public.meeting_attendance_sessions to anon, authenticated;

alter table public.meetings enable row level security;
alter table public.meeting_attendance_sessions enable row level security;

drop policy if exists meetings_bot_all on public.meetings;
create policy meetings_bot_all
  on public.meetings for all to anon, authenticated
  using (true) with check (true);

drop policy if exists meeting_attendance_bot_all on public.meeting_attendance_sessions;
create policy meeting_attendance_bot_all
  on public.meeting_attendance_sessions for all to anon, authenticated
  using (true) with check (true);
