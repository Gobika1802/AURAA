import type { SupabaseClient } from "@supabase/supabase-js";

export type Profile = {
  id: string;
  email: string;
  display_name: string;
  handle: string;
  role: string;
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

// Ensure a public.users row exists for the logged-in auth user.
// Existing accounts made before this existed get a row on first dashboard visit.
export async function ensureProfile(
  supabase: SupabaseClient,
  authUser: { email?: string; user_metadata?: Record<string, unknown> },
  captainEmail: string,
): Promise<Profile | null> {
  const email = (authUser.email || "").toLowerCase();
  if (!email) return null;

  const existing = await fetchProfileByEmail(supabase, email);
  if (existing) return existing;

  const displayName =
    String(authUser.user_metadata?.display_name || "").trim() || email.split("@")[0] || "Member";
  const isCaptain = captainEmail && email === captainEmail.toLowerCase();
  const base = makeHandleBase(displayName);

  for (let attempt = 0; attempt < 4; attempt++) {
    const handle = attempt === 0 ? base : `${base}_${Math.floor(1000 + Math.random() * 9000)}`;
    const { error } = await supabase.from("users").insert({
      email,
      display_name: displayName,
      handle,
      role: isCaptain ? "CAPTAIN" : "MEMBER",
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
