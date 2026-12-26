-- BeeLert v2: birthday lives on the Auraa user row; festivals stay separate.
-- Apply AFTER 07_beelert_reminders.sql. Safe to re-run.
--
-- Birthday: `public.users.birthday` (date, nullable) + `discord_user_id`
-- (text, nullable, unique when set). BeeLert v2 wishes
-- (features/wishes.js) reads users where both are set, matches the
-- month-day (MM-DD) of `birthday` against today (IST), and mentions
-- <@discord_user_id>. The legacy standalone `birthdays` table
-- (discord_user_id, name, month_day) is still honoured by the bot as a
-- fallback only when the users query errors/returns nothing (see below).
--
-- No separate birthdays table is created by this migration. If a legacy
-- `birthdays` table already exists in the live DB, rows whose
-- discord_user_id already matches a users row are backfilled into
-- users.birthday (year = current year, month-day preserved).

alter table public.users
  add column if not exists birthday date,
  add column if not exists discord_user_id text;

comment on column public.users.birthday is
  'Date of birth (profile). BeeLert matches month-day (MM-DD) for birthday wishes.';
comment on column public.users.discord_user_id is
  'Linked Discord user id (numeric snowflake as text). Used by BeeLert to mention the member.';

create unique index if not exists users_discord_user_id_idx
  on public.users (discord_user_id)
  where discord_user_id is not null and discord_user_id <> '';

-- BeeLert (publishable/anon key) reads these two columns plus display_name
-- (already granted in 02/03). Authenticated owners can already update their
-- own full row (users_update_own in 05), so no new write policy is needed.
grant select (birthday, discord_user_id) on public.users to anon, authenticated;

-- Best-effort backfill from a legacy birthdays table, if one exists.
-- Never fails the migration: any shape mismatch is logged and skipped.
do $$
begin
  if to_regclass('public.birthdays') is not null then
    begin
      update public.users u
      set birthday = make_date(extract(year from now())::int,
                               split_part(b.month_day, '-', 1)::int,
                               split_part(b.month_day, '-', 2)::int)
      from public.birthdays b
      where u.discord_user_id = b.discord_user_id
        and u.birthday is null
        and b.month_day ~ '^[0-9]{2}-[0-9]{2}$';
    exception when others then
      raise notice '08: legacy birthdays backfill skipped (%)', sqlerrm;
    end;
  end if;
end $$;

-- Festivals (separate table) ---------------------------------------------------
-- BeeLert sends a template greeting (no AI) on festival_date, mentioning the
-- clan role. Dates are seeded here via the portal/SQL editor.

create table if not exists public.festivals (
  id            uuid primary key default gen_random_uuid(),
  name          text not null,
  festival_date date not null,
  emoji         text not null default '🎉',
  type          text not null default '',
  year          integer,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),

  unique (name, festival_date)
);

create index if not exists festivals_festival_date_idx
  on public.festivals (festival_date);

drop trigger if exists festivals_set_updated_at on public.festivals;
create trigger festivals_set_updated_at
  before update on public.festivals
  for each row execute function public.set_updated_at();

-- Grants + RLS -----------------------------------------------------------------
-- Public read (portal may display upcoming festivals); captain-only writes,
-- same captain-email pattern as 03_restore_public_site.sql. BeeLert only reads.

grant select on public.festivals to anon, authenticated;
grant insert, update, delete on public.festivals to authenticated;

alter table public.festivals enable row level security;

drop policy if exists festivals_public_read on public.festivals;
create policy festivals_public_read
  on public.festivals for select to anon, authenticated
  using (true);

drop policy if exists festivals_captain_write on public.festivals;
create policy festivals_captain_write
  on public.festivals for all to authenticated
  using (lower(auth.jwt() ->> 'email') = lower('ggobikak@gmail.com'))
  with check (lower(auth.jwt() ->> 'email') = lower('ggobikak@gmail.com'));
