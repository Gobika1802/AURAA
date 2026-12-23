# AURA7F Clan Community

Restored public clan website — as it was before the member login/dashboard version.
No member signup, no dashboard, no side navbar. Everyone can browse; only
Captain Basher logs in to manage clan events.

## Pages (top navbar)

- **Home** (`/`) — Seven Forces. One Aura. Latest news + upcoming events.
- **News** (`/news`, `/news/[slug]`) — clan announcements.
- **Clan Events** (`/events`) — events and member participation, public.
- **Members** (`/members`, `/members/[handle]`) — clan roster.
- **About** (`/about`) — about AURA7F.
- **Rules** (`/rules`) — clan rules.
- **Join** (`/join`) — application form (saved to Supabase `applications`).
- **Contact** (`/contact`) — contact form (saved to Supabase `contact_messages`).
- **Login** (`/login`) — Captain Basher only (Supabase Auth email + password).
- **Admin** (`/admin`, `/admin/events`) — captain-only: review applications/messages,
  create/edit/delete clan events and participation records.

Static fallback content (`src/lib/site-data.ts`) is shown for News/Members/Events
when the database has no rows yet — this is the pre-database-connect content.

## Setup

1. Install: `npm install`
2. Copy env: `Copy-Item .env.example .env`, then fill in values.
3. Supabase migrations, in order, via SQL Editor or `supabase db push`:
   - `supabase/migrations/20261222175550_init.sql`
   - `supabase/migrations/20261222185404_public_read_access.sql`
   - `supabase/migrations/20261223000000_restore_public_site.sql`
     (adds `applications` + `contact_messages`, captain-only write policies for events.
     If the captain email in `.env` changes, update the email in this SQL too.)
4. Create the captain in Supabase Dashboard → Authentication → Users
   (same email/password as `CAPTAIN_EMAIL` / `CAPTAIN_PASSWORD` in `.env`),
   and make sure a matching row exists in `public.users` with `role = 'CAPTAIN'`.
5. Run: `npm run dev` → http://localhost:3000

## Scripts

- `npm run dev`
- `npm run build`
- `npm run start`
- `npm run lint`
