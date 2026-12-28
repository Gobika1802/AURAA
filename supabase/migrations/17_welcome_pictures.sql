-- Welcome pictures: one row per image shown (in rotation) on new-member joins.
-- Apply in Supabase SQL Editor. Safe to re-run.
--
-- BeeLert/v2/features/welcome.js picks the least-recently-shown active row
-- (last_shown_at nulls first, then sort_order, then created_at), sends its
-- pic_url with the welcome message, then stamps last_shown_at = now() so
-- the next join gets the next picture. Insert rows with pic_url (and an
-- optional sort_order) to add pictures to the rotation.

create table if not exists public.welcome_pictures (
  id            uuid primary key default gen_random_uuid(),
  pic_url       text not null check (pic_url <> ''),
  sort_order    integer not null default 0,
  is_active     boolean not null default true,
  last_shown_at timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create index if not exists welcome_pictures_rotation_idx
  on public.welcome_pictures (is_active, last_shown_at, sort_order, created_at);

drop trigger if exists welcome_pictures_set_updated_at on public.welcome_pictures;
create trigger welcome_pictures_set_updated_at
  before update on public.welcome_pictures
  for each row execute function public.set_updated_at();

comment on column public.welcome_pictures.pic_url is
  'Image URL attached to new-member welcome posts (BeeLert).';
comment on column public.welcome_pictures.last_shown_at is
  'Last time this picture was shown in a welcome message (rotation cursor).';

-- Same bot-access pattern as festivals/meetings: BeeLert uses the publishable key.
grant select, insert, update, delete on public.welcome_pictures to anon, authenticated;

alter table public.welcome_pictures enable row level security;

drop policy if exists welcome_pictures_bot_all on public.welcome_pictures;
create policy welcome_pictures_bot_all
  on public.welcome_pictures for all to anon, authenticated
  using (true) with check (true);
