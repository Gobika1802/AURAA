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
3. Supabase migrations, in order, via SQL Editor or `supabase db push`
   (the numbered files in `supabase/migrations/`, `01` → `14`).
   Migration `12_captain_role_based_access.sql` makes captaincy DB-role-based;
   migrations `13_add_basher_guest_role_values.sql` + `14_four_roles_basher_member_guest.sql`
   add the four roles (step 4). Run 13 on its own first — Postgres forbids using a
   new enum value in the same transaction that adds it (55P04).
4. Roles live in `public.users.role` (migrations 13+14). There is no role env config:
   - `CAPTAIN` — all access: creates/deletes events, festivals, applications,
     contact messages, and manages user roles on `/admin/users`.
   - `BASHER` — core AURA7F clan member: personal dashboard (projects, tasks,
     certificates, roadmap), listed on `/members`, can register for events.
   - `MEMBER` — partner/external clan member: login + event registration only,
     no dashboard, not on `/members` (`origin_clan` stores their home clan).
   - `GUEST` — default for every new sign-up: private personal workspace only,
     no event registration, not on `/members`.
   Create the captain in Supabase Dashboard → Authentication → Users with a
   matching `public.users` row, `role = 'CAPTAIN'` (migration 12 bootstraps the
   existing captain). Afterwards grant/revoke any role on `/admin/users` or by
   updating that column. Non-captains cannot change their own role (guard
   trigger in migration 14). Approving a `/join` application also promotes a
   matching account to `BASHER`.
5. Run: `npm run dev` → http://localhost:3000

## Scripts

- `npm run dev`
- `npm run build`
- `npm run start`
- `npm run lint`
