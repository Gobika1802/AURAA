// Seed BeeLert v2 config data from the legacy BeeLert DB into the Aura DB.
//
//   node scripts/seed-beelert-v2-config.mjs           # dry-run (prints plan)
//   node scripts/seed-beelert-v2-config.mjs --apply   # writes
//
// Source (old DB):  ../../BeeLert/.env  (SUPABASE_URL / SUPABASE_KEY)
//                   override with OLD_SUPABASE_URL / OLD_SUPABASE_KEY
// Target (Aura DB): ../.env             (NEXT_PUBLIC_SUPABASE_URL /
//                                        NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY)
//                   override with NEW_SUPABASE_URL / NEW_SUPABASE_KEY
//
// Tables seeded (config + live settings only -- NO history):
//   progress_reminder_config  (1 row)   insert if same channel pair absent
//   voice_monitor_config      (1 row)   insert if no active row present
//   festivals                 (27 rows) upsert on (name, festival_date);
//                                         old `date` is DD/MM -> this year's
//                                         YYYY-MM-DD. Roll the year in the
//                                         portal each year (full-date column).
//   daily_reminders           (3 rows)  upsert on (user_id)
//
// Idempotent: safe to re-run. Old integer/string ids are dropped (new tables
// use uuid PKs); natural keys above are the conflict targets.

import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const APPLY = process.argv.includes("--apply");

function parseEnv(path) {
  const out = {};
  for (const line of readFileSync(path, "utf8").split(/\r?\n/)) {
    const i = line.indexOf("=");
    if (i > 0 && !line.startsWith("#")) {
      out[line.slice(0, i).trim()] = line.slice(i + 1).trim().replace(/^"|"$/g, "");
    }
  }
  return out;
}

const oldEnv = parseEnv(join(here, "..", "..", "BeeLert", ".env"));
const newEnv = parseEnv(join(here, "..", ".env"));

const oldDb = createClient(
  process.env.OLD_SUPABASE_URL || oldEnv.SUPABASE_URL,
  process.env.OLD_SUPABASE_KEY || oldEnv.SUPABASE_KEY,
  { auth: { persistSession: false } },
);
const newDb = createClient(
  process.env.NEW_SUPABASE_URL || newEnv.NEXT_PUBLIC_SUPABASE_URL || newEnv.SUPABASE_URL,
  process.env.NEW_SUPABASE_KEY || newEnv.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || newEnv.SUPABASE_KEY,
  { auth: { persistSession: false } },
);

async function all(client, table) {
  const { data, error } = await client.from(table).select("*").limit(1000);
  if (error) throw new Error(`${table}: ${error.message}`);
  return data || [];
}

const hhmm = (v, dflt) => (/^([01]\d|2[0-3]):[0-5]\d/.test(String(v ?? "")) ? String(v).slice(0, 5) : dflt);
const strArray = (v) => {
  if (Array.isArray(v)) return v.map(String);
  if (typeof v !== "string" || !v.trim()) return [];
  try { const p = JSON.parse(v); if (Array.isArray(p)) return p.map(String); } catch { /* comma list */ }
  return v.replace(/[\[\]"']/g, "").split(",").map((s) => s.trim()).filter(Boolean);
};

function festivalDate(ddmm, year) {
  const m = /^(\d{2})\/(\d{2})$/.exec(String(ddmm ?? "").trim());
  if (!m) return null;
  const iso = `${year}-${m[2]}-${m[1]}`;
  const d = new Date(`${iso}T00:00:00Z`);
  // Rejects overflow like 29/02 in a non-leap year (rolls into March).
  if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== iso) return null;
  return iso;
}

async function main() {
  console.log(APPLY ? "APPLY mode — writing to Aura DB" : "DRY-RUN — pass --apply to write");

  // --- progress_reminder_config -------------------------------------------
  const progressCfg = await all(oldDb, "progress_reminder_config");
  const existingPairs = await all(newDb, "progress_reminder_config");
  for (const r of progressCfg) {
    const row = {
      is_active: r.is_active ?? true,
      community_server_id: String(r.community_server_id ?? ""),
      community_progress_channel_id: String(r.community_progress_channel_id ?? ""),
      clan_server_id: String(r.clan_server_id ?? ""),
      clan_reminder_channel_id: String(r.clan_reminder_channel_id ?? ""),
      tracked_members: strArray(r.tracked_members),
      first_reminder_time: hhmm(r.first_reminder_time, "21:00"),
      second_reminder_time: hhmm(r.second_reminder_time, "23:00"),
      inactive_alert_time: hhmm(r.inactive_alert_time, "10:00"),
      created_at: r.created_at,
      updated_at: r.updated_at,
    };
    const dupe = existingPairs.some(
      (e) => e.community_progress_channel_id === row.community_progress_channel_id
        && e.clan_reminder_channel_id === row.clan_reminder_channel_id,
    );
    console.log(`progress_reminder_config: ${dupe ? "SKIP (pair exists)" : "INSERT"} tracked=${row.tracked_members.length}`);
    if (!dupe && APPLY) {
      const { error } = await newDb.from("progress_reminder_config").insert(row);
      if (error) throw new Error(`progress_reminder_config insert: ${error.message}`);
    }
  }

  // --- voice_monitor_config -------------------------------------------------
  const voiceCfg = await all(oldDb, "voice_monitor_config");
  const existingVoice = await all(newDb, "voice_monitor_config");
  const hasActiveVoice = existingVoice.some((e) => e.is_active);
  for (const r of voiceCfg) {
    console.log(`voice_monitor_config: ${hasActiveVoice ? "SKIP (active row exists)" : "INSERT"} report=${r.report_channel_id}`);
    if (hasActiveVoice || !APPLY) continue;
    const row = {
      is_active: r.is_active ?? true,
      main_server_id: String(r.main_server_id ?? ""),
      clan_server_id: String(r.clan_server_id ?? r.voice_report_server_id ?? ""),
      voice_report_server_id: String(r.voice_report_server_id ?? ""),
      report_channel_id: String(r.report_channel_id ?? ""),
      cron_schedule: String(r.cron_schedule ?? "0 23 * * *"),
      aura_vc_id: String(r.aura_vc_id ?? ""),
      belmont_vc_id: String(r.belmont_vc_id ?? ""),
      lumina_vc_id: String(r.lumina_vc_id ?? ""),
      shadastria_vc_id: String(r.shadastria_vc_id ?? ""),
      created_at: r.created_at,
      updated_at: r.updated_at,
    };
    const { error } = await newDb.from("voice_monitor_config").insert(row);
    if (error) throw new Error(`voice_monitor_config insert: ${error.message}`);
  }

  // --- festivals --------------------------------------------------------------
  const year = new Date().getFullYear();
  const festivals = await all(oldDb, "festivals");
  const festRows = [];
  for (const r of festivals) {
    const fd = festivalDate(r.date, year);
    if (!fd) { console.log(`festivals: SKIP ${r.name} (${r.date}) — not a valid ${year} date`); continue; }
    festRows.push({
      name: r.name,
      festival_date: fd,
      emoji: r.emoji ?? "🎉",
      type: r.type ?? "",
      year,
      created_at: r.created_at,
    });
  }
  console.log(`festivals: UPSERT ${festRows.length} rows (year=${year})`);
  if (APPLY && festRows.length) {
    // festivals is captain-write only (migration 08): the publishable key
    // BeeLert uses is read-only there, so this upsert is permission-denied
    // by design. Seed via supabase/migrations/11_seed_festivals.sql in the
    // Supabase SQL editor instead; continue with the remaining tables.
    const { error } = await newDb.from("festivals").upsert(festRows, { onConflict: "name,festival_date" });
    if (error) {
      console.warn(`festivals: SKIPPED (${error.message}) — run 11_seed_festivals.sql in the SQL editor`);
    }
  }

  // --- daily_reminders ---------------------------------------------------------
  const reminders = await all(oldDb, "daily_reminders");
  const remRows = reminders
    .filter((r) => hhmm(r.time, null))
    .map((r) => ({
      user_id: String(r.user_id),
      time: hhmm(r.time, "21:00"),
      custom_message: r.custom_message ?? null,
      is_active: r.is_active ?? true,
      created_at: r.created_at,
      updated_at: r.updated_at,
    }));
  console.log(`daily_reminders: UPSERT ${remRows.length} rows`);
  if (APPLY && remRows.length) {
    const { error } = await newDb.from("daily_reminders").upsert(remRows, { onConflict: "user_id" });
    if (error) throw new Error(`daily_reminders upsert: ${error.message}`);
  }

  console.log(APPLY ? "Done." : "Dry-run done. Re-run with --apply to write.");
}

main().catch((e) => { console.error("FAILED:", e.message); process.exit(1); });
