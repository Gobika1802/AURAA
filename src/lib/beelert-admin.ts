// Shared helpers for the Captain-only BeeLert admin pages (/admin/beelert/*).
// All pages run under AdminGuard (users.role = "CAPTAIN") and talk to the
// same Supabase project BeeLert v2 uses (migrations 07-10, 17, 18).

export const BEELERT_WRITE_HINT =
  "If this keeps failing: you must be signed in as Captain (users.role = 'CAPTAIN') and migration 18_beelert_captain_admin.sql must be applied in the Supabase SQL Editor.";

/** Today in Asia/Kolkata as YYYY-MM-DD (matches BeeLert's IST dates). */
export function todayIst(): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const get = (t: string) => parts.find((p) => p.type === t)?.value || "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

/** Render a YYYY-MM-DD date readably without timezone shifting the day. */
export function formatYmd(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || "");
  if (!m) return iso || "—";
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
}

/** "HH:MM" 24h check — same shape BeeLert stores as TEXT in the DB. */
export function isValidHHMM(v: string): boolean {
  return /^([01][0-9]|2[0-3]):[0-5][0-9]$/.test(v.trim());
}

/** Seconds -> "1h 5m" / "12m" / "45s". */
export function formatDuration(totalSeconds: number | null | undefined): string {
  const s = Math.max(0, Math.floor(Number(totalSeconds) || 0));
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m`;
  return `${Math.floor(m / 60)}h ${m % 60}m`;
}

/** Split a textarea of Discord IDs (comma/whitespace separated) into a clean list. */
export function parseIdList(raw: string): string[] {
  return raw
    .split(/[\s,]+/)
    .map((x) => x.trim())
    .filter(Boolean);
}
