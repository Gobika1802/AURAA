-- Birthday wish picture URL on user profile.
-- Apply in Supabase SQL Editor. Safe to re-run.

alter table public.users
  add column if not exists birthday_pic_url text not null default '';

comment on column public.users.birthday_pic_url is
  'Optional image URL attached to birthday wish posts (BeeLert).';

-- BeeLert (publishable/anon key) reads this for birthday wishes.
grant select (birthday_pic_url) on public.users to anon, authenticated;
