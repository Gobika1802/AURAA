import type { SupabaseClient } from "@supabase/supabase-js";

// The four roles on public.users.role (migrations 13+14):
//   CAPTAIN  clan captain — all access, manages events/users/applications.
//   BASHER   core AURA7F clan member — personal dashboard, on /members,
//            can register for events.
//   MEMBER   partner/external clan member — login + event registration only.
//   GUEST    default at sign-up — private personal workspace only.
export type UserRole = "CAPTAIN" | "BASHER" | "MEMBER" | "GUEST";

export const ALL_ROLES: UserRole[] = ["CAPTAIN", "BASHER", "MEMBER", "GUEST"];

export const ROLE_LABELS: Record<UserRole, string> = {
  CAPTAIN: "Captain",
  BASHER: "Basher",
  MEMBER: "Member",
  GUEST: "Guest",
};

export const ROLE_DESCRIPTIONS: Record<UserRole, string> = {
  CAPTAIN: "Clan captain — full access: events, festivals, applications, and user roles.",
  BASHER: "Core AURA7F clan member — dashboard (projects, tasks, roadmap), listed on the members page, can register for events.",
  MEMBER: "Partner-clan member — can login and register for clan events. No personal dashboard.",
  GUEST: "Guest — private personal workspace (own projects, tasks, roadmap). Not listed as a clan member and cannot register for events yet.",
};

/** Roles shown on the public /members roster (core clan only). */
export function isClanRosterRole(role: string | null | undefined): boolean {
  return role === "CAPTAIN" || role === "BASHER";
}

/** Personal dashboard (projects/tasks/certificates/roadmap). MEMBER excluded. */
export function hasDashboardAccess(role: string | null | undefined): boolean {
  return role === "CAPTAIN" || role === "BASHER" || role === "GUEST";
}

/** May register for events (own event_participations row). GUEST excluded. */
export function canRegisterForEvents(role: string | null | undefined): boolean {
  return role === "CAPTAIN" || role === "BASHER" || role === "MEMBER";
}

export function isCaptainRole(role: string | null | undefined): boolean {
  return role === "CAPTAIN";
}

export type Profile = {
  id: string;
  email: string;
  display_name: string;
  handle: string;
  role: UserRole;
  origin_clan: string;
  bio: string;
  avatar_url: string;
  clan_achievements: string;
  discord_username: string;
  duolingo_username: string;
  current_streak: number;
  streak_kind: string;
  league: string;
  league_tier: string;
  league_updated_at: string | null;
  domain: string;
  domain_branch: string;
  birthday_pic_url: string;
  // Completed roadmap topic keys per "<domain>|<branch>" roadmap.
  roadmap_progress?: Record<string, string[]> | null;
  joined_at: string;
};

export function makeHandleBase(name: string) {
  const base = name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9_]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 18);
  return base || "member";
}

export async function fetchProfileByEmail(
  supabase: SupabaseClient,
  email: string,
): Promise<Profile | null> {
  const { data } = await supabase.from("users").select("*").eq("email", email.toLowerCase()).maybeSingle();
  return (data as Profile) || null;
}

// Captain is decided by the DB only: public.users.role === "CAPTAIN".
// There is no captain env/config anywhere — grant or revoke roles in the
// database / /admin/users page (see migrations 12-14).
export async function isCaptainByEmail(
  supabase: SupabaseClient,
  email: string | null | undefined,
): Promise<boolean> {
  if (!email) return false;
  const profile = await fetchProfileByEmail(supabase, email);
  return profile?.role === "CAPTAIN";
}

export async function fetchRoleByEmail(
  supabase: SupabaseClient,
  email: string | null | undefined,
): Promise<UserRole | null> {
  if (!email) return null;
  const profile = await fetchProfileByEmail(supabase, email);
  return (profile?.role as UserRole | undefined) ?? null;
}

// Ensure a public.users row exists for the logged-in auth user.
// Existing accounts made before this existed get a row on first dashboard visit.
// New rows are always GUEST; the Captain promotes to MEMBER/BASHER/CAPTAIN
// in the DB or on /admin/users (the guard trigger in migration 14 also
// forces GUEST on API inserts, so this cannot be bypassed at sign-up).
export async function ensureProfile(
  supabase: SupabaseClient,
  authUser: { email?: string; user_metadata?: Record<string, unknown> },
): Promise<Profile | null> {
  const email = (authUser.email || "").toLowerCase();
  if (!email) return null;

  const existing = await fetchProfileByEmail(supabase, email);
  if (existing) return existing;

  const displayName =
    String(authUser.user_metadata?.display_name || "").trim() || email.split("@")[0] || "Member";
  const base = makeHandleBase(displayName);

  for (let attempt = 0; attempt < 4; attempt++) {
    const handle = attempt === 0 ? base : `${base}_${Math.floor(1000 + Math.random() * 9000)}`;
    const { error } = await supabase.from("users").insert({
      email,
      display_name: displayName,
      handle,
      role: "GUEST",
      password_hash: "supabase-auth",
    });
    if (!error) break;
    if (error.message.toLowerCase().includes("email")) break;
  }

  return fetchProfileByEmail(supabase, email);
}

export function toDateInput(value: string | null | undefined): string {
  if (!value) return "";
  const d = new Date(value);
  if (isNaN(d.getTime())) return "";
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function formatBytes(bytes: number) {
  if (!bytes) return "";
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
