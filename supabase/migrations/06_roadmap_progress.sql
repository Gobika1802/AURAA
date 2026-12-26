-- Roadmap topic progress: completed topic keys per user, stored on the
-- existing public.users row (same owner-scoped policies as domain/domain_branch).
-- Apply in the Supabase SQL Editor (or `supabase db push`) after the earlier
-- migrations. Safe to run more than once.
--
-- Shape: { "<domain>|<branch>": ["<stageIndex>:<topicIndex>", ...], ... }
-- Only completed topics are stored; an absent key means nothing completed
-- for that roadmap yet.

alter table public.users
  add column if not exists roadmap_progress jsonb not null default '{}'::jsonb;
