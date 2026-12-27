-- BeeLert v2: seed festivals (copied from the legacy BeeLert DB).
-- Apply in the Supabase SQL Editor (captain/service context): the bot's
-- publishable key is read-only on public.festivals (see migration 08).
-- Source rows used DD/MM dates, so festival_date is seeded for 2026 as a
-- full date. Roll 2026 -> next year here (or in the portal) each January
-- so the bot's "festival_date = today" check keeps firing.
-- Safe to re-run: upserts on the (name, festival_date) unique constraint.

insert into public.festivals (name, festival_date, emoji, type, year)
values
  ('Thaipusam', DATE '2026-02-01', '🕉️', 'hindu', 2026),
  ('Milad-un-Nabi', DATE '2026-06-06', '🌙', 'muslim', 2026),
  ('New Year', DATE '2026-01-01', '🎆', 'global', 2026),
  ('Pongal', DATE '2026-01-14', '🌾', 'hindu', 2026),
  ('Republic Day', DATE '2026-01-26', '🇮🇳', 'global', 2026),
  ('Diwali', DATE '2026-11-08', '🪔', 'hindu', 2026),
  ('Maha Shivaratri', DATE '2026-02-15', '🕉️', 'hindu', 2026),
  ('Holi', DATE '2026-03-05', '🕉️', 'hindu', 2026),
  ('Good Friday', DATE '2026-04-03', '✝️', 'christian', 2026),
  ('Easter Sunday', DATE '2026-04-05', '✝️', 'christian', 2026),
  ('Tamil New Year', DATE '2026-04-14', '🕉️', 'hindu', 2026),
  ('Akshaya Tritiya', DATE '2026-04-21', '🕉️', 'hindu', 2026),
  ('Vaigasi Visakam', DATE '2026-05-10', '🕉️', 'hindu', 2026),
  ('Eid ul-Adha', DATE '2026-05-27', '🌙', 'muslim', 2026),
  ('Ramadan Start', DATE '2026-02-18', '🌙', 'muslim', 2026),
  ('Independence Day', DATE '2026-08-15', '🇮🇳', 'global', 2026),
  ('Aadi Perukku', DATE '2026-08-03', '🎉', 'hindu', 2026),
  ('Vinayagar Chaturthi', DATE '2026-09-17', '🐘', 'hindu', 2026),
  ('Onam', DATE '2026-08-27', '🌼', 'hindu', 2026),
  ('Ayudha Puja', DATE '2026-10-21', '🎉', 'hindu', 2026),
  ('Krishna Jayanthi', DATE '2026-09-03', '🎉', 'hindu', 2026),
  ('Karthigai Deepam', DATE '2026-11-15', '🔥', 'hindu', 2026),
  ('Christmas', DATE '2026-12-25', '🎄', 'christian', 2026),
  ('Navaratri Start', DATE '2026-10-11', '🎉', 'hindu', 2026),
  ('Dussehra', DATE '2026-10-19', '🏹', 'hindu', 2026),
  ('Eid ul-Fitr', DATE '2026-03-20', '🌙', 'muslim', 2026),
  ('Muharram', DATE '2026-06-06', '🌙', 'muslim', 2026)
on conflict (name, festival_date) do update
  set emoji = excluded.emoji,
      type = excluded.type,
      year = excluded.year,
      updated_at = now();
