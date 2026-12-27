-- STEP 1 of the four-role change: add the new enum values ONLY.
--
-- Run this file ON ITS OWN in the Supabase SQL Editor and let it commit
-- before running 14_four_roles_basher_member_guest.sql.
--
-- Why separate: Postgres forbids using a new enum value in the same
-- transaction that adds it ("unsafe use of new value ... must be committed
-- before they can be used", SQLSTATE 55P04). The SQL Editor runs a pasted
-- script in one transaction, so enum adds + a script that uses 'BASHER' /
-- 'GUEST' in the same paste always fails. Running just these two ALTERs
-- first (they commit immediately) removes the problem.
--
-- Safe to re-run (`if not exists`).

alter type public.user_role add value if not exists 'BASHER';
alter type public.user_role add value if not exists 'GUEST';
