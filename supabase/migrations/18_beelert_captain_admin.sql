-- BeeLert v2 admin from Auraa: Captain (users.role = 'CAPTAIN', see
-- migration 12 is_captain()) manages BeeLert DB-backed features from the
-- portal admin pages (/admin/beelert/*, /admin/users, /admin/festivals).
-- Apply AFTER 17_welcome_pictures.sql, in the Supabase SQL Editor (or
-- `supabase db push`). Safe to re-run.
--
-- Editable by Captain from Auraa (config the bot also reads):
--   progress_reminder_config  -> /admin/beelert/progress
--   voice_monitor_config      -> /admin/beelert/voice
--   welcome_pictures          -> /admin/beelert/welcome
--   festivals                 -> /admin/festivals (captain policy in 12)
--   users.birthday/discord_user_id -> /admin/users (captain update in 14,
--                                column grants in 05/08; no new policy here)
--
-- Read-only for Captain from Auraa (bot-written, shown for oversight):
--   daily_reminders, progress_updates, progress_reminder_logs,
--   meetings, meeting_attendance_sessions,
--   daily_voice_monitor_sessions, daily_voice_report_logs
--
-- NOTE: the bot_* policies from migrations 07/09/10/17 (anon+authenticated,
-- using (true)) are intentionally KEPT: BeeLert v5 talks to this DB with
-- the publishable (anon) key, and revoking anon access would break it.
-- These captain policies are additive — they are what makes the portal
-- writes work for a signed-in Captain, and they become the only write
-- path once the bot is moved to the secret/service key and the bot_*
-- policies are dropped (see the tightening note in migration 07).

-- Config: Captain full access ----------------------------------------------

drop policy if exists progress_config_captain_write on public.progress_reminder_config;
create policy progress_config_captain_write
  on public.progress_reminder_config for all to authenticated
  using (public.is_captain())
  with check (public.is_captain());

drop policy if exists voice_monitor_config_captain_write on public.voice_monitor_config;
create policy voice_monitor_config_captain_write
  on public.voice_monitor_config for all to authenticated
  using (public.is_captain())
  with check (public.is_captain());

drop policy if exists welcome_pictures_captain_write on public.welcome_pictures;
create policy welcome_pictures_captain_write
  on public.welcome_pictures for all to authenticated
  using (public.is_captain())
  with check (public.is_captain());

-- Bot-written data: Captain read-only ---------------------------------------

drop policy if exists daily_reminders_captain_read on public.daily_reminders;
create policy daily_reminders_captain_read
  on public.daily_reminders for select to authenticated
  using (public.is_captain());

drop policy if exists progress_updates_captain_read on public.progress_updates;
create policy progress_updates_captain_read
  on public.progress_updates for select to authenticated
  using (public.is_captain());

drop policy if exists progress_logs_captain_read on public.progress_reminder_logs;
create policy progress_logs_captain_read
  on public.progress_reminder_logs for select to authenticated
  using (public.is_captain());

drop policy if exists meetings_captain_read on public.meetings;
create policy meetings_captain_read
  on public.meetings for select to authenticated
  using (public.is_captain());

drop policy if exists meeting_attendance_captain_read on public.meeting_attendance_sessions;
create policy meeting_attendance_captain_read
  on public.meeting_attendance_sessions for select to authenticated
  using (public.is_captain());

drop policy if exists voice_sessions_captain_read on public.daily_voice_monitor_sessions;
create policy voice_sessions_captain_read
  on public.daily_voice_monitor_sessions for select to authenticated
  using (public.is_captain());

drop policy if exists voice_report_logs_captain_read on public.daily_voice_report_logs;
create policy voice_report_logs_captain_read
  on public.daily_voice_report_logs for select to authenticated
  using (public.is_captain());
