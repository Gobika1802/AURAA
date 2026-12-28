-- Festival wish picture URL.
-- Apply in Supabase SQL Editor. Safe to re-run.

alter table public.festivals
  add column if not exists pic_url text not null default '';

comment on column public.festivals.pic_url is
  'Optional image URL attached …/BeeLert main';
