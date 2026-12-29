"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { getSupabaseBrowserClient } from "@/lib/supabase-browser";
import { Field, FormMessage, type ClientFormState } from "@/components/ui";
import { BEELERT_WRITE_HINT, formatDuration, formatYmd } from "@/lib/beelert-admin";

type VoiceConfig = {
  id: string;
  is_active: boolean;
  main_server_id: string;
  clan_server_id: string;
  voice_report_server_id: string;
  report_channel_id: string;
  cron_schedule: string;
  aura_vc_id: string;
  belmont_vc_id: string;
  lumina_vc_id: string;
  shadastria_vc_id: string;
};

type ReportLog = {
  id: string;
  report_date: string;
  total_sessions: number;
  active_members: number;
  total_duration_seconds: number;
  status: string;
  sent_at: string | null;
};

type VoiceSession = {
  id: string;
  discord_user_id: string;
  display_name: string;
  clan_name: string;
  channel_name: string;
  session_date: string;
  duration_seconds: number;
};

const CLAN_FIELDS = [
  { label: "AURA voice channel ID", name: "auraVcId", key: "aura_vc_id" as const },
  { label: "BELMONT voice channel ID", name: "belmontVcId", key: "belmont_vc_id" as const },
  { label: "LUMINA voice channel ID", name: "luminaVcId", key: "lumina_vc_id" as const },
  { label: "SHADASTRIA voice channel ID", name: "shadastriaVcId", key: "shadastria_vc_id" as const },
];

export default function AdminBeeLertVoicePage() {
  const [config, setConfig] = useState<VoiceConfig | null>(null);
  const [extraActiveCount, setExtraActiveCount] = useState(0);
  const [reports, setReports] = useState<ReportLog[]>([]);
  const [sessions, setSessions] = useState<VoiceSession[]>([]);
  const [state, setState] = useState<ClientFormState>({ ok: false, message: "" });
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    setLoading(true);
    const [cfg, reportRows, sessionRows] = await Promise.all([
      supabase.from("voice_monitor_config").select("*").order("created_at", { ascending: true }),
      supabase.from("daily_voice_report_logs").select("id, report_date, total_sessions, active_members, total_duration_seconds, status, sent_at").order("report_date", { ascending: false }).limit(10),
      supabase.from("daily_voice_monitor_sessions").select("id, discord_user_id, display_name, clan_name, channel_name, session_date, duration_seconds").order("session_date", { ascending: false }).order("join_time", { ascending: false }).limit(25),
    ]);
    if (cfg.data) {
      const rows = cfg.data as VoiceConfig[];
      const active = rows.filter((r) => r.is_active);
      setConfig(active[0] || rows[0] || null);
      setExtraActiveCount(Math.max(0, active.length - 1));
    }
    if (reportRows.data) setReports(reportRows.data as ReportLog[]);
    if (sessionRows.data) setSessions(sessionRows.data as VoiceSession[]);
    setLoading(false);
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time load on mount
    load();
  }, [load]);

  async function saveConfig(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    const fd = new FormData(e.currentTarget);
    const row = {
      main_server_id: String(fd.get("mainServerId") || "").trim(),
      clan_server_id: String(fd.get("clanServerId") || "").trim(),
      voice_report_server_id: String(fd.get("voiceReportServerId") || "").trim(),
      report_channel_id: String(fd.get("reportChannelId") || "").trim(),
      cron_schedule: String(fd.get("cronSchedule") || "").trim() || "0 23 * * *",
      aura_vc_id: String(fd.get("auraVcId") || "").trim(),
      belmont_vc_id: String(fd.get("belmontVcId") || "").trim(),
      lumina_vc_id: String(fd.get("luminaVcId") || "").trim(),
      shadastria_vc_id: String(fd.get("shadastriaVcId") || "").trim(),
      is_active: String(fd.get("isActive") || "true") === "true",
    };
    const { error } = config
      ? await supabase.from("voice_monitor_config").update(row).eq("id", config.id)
      : await supabase.from("voice_monitor_config").insert(row);
    setState(
      error
        ? { ok: false, message: `Could not save voice config: ${error.message}. ${BEELERT_WRITE_HINT}` }
        : { ok: true, message: config ? "Voice config saved. BeeLert applies it on its next config load / restart." : "Voice config created. BeeLert applies it on its next config load / restart." },
    );
    if (!error) load();
  }

  return (
    <main className="container-shell py-10 sm:py-14">
      <p className="section-kicker">Captain Basher · BeeLert</p>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl font-bold text-white">Voice Monitor</h1>
          <p className="mt-3 max-w-2xl text-muted">
            Only Captain Basher can change this. BeeLert tracks the four clan voice channels below and posts
            the daily 23:00 IST report embed to the meeting summary channel. Empty IDs fall back to the
            bot&apos;s env defaults.
          </p>
        </div>
        <Link href="/admin/beelert" className="btn btn-secondary">BeeLert DB hub</Link>
      </div>

      <div className="mt-8"><FormMessage state={state} /></div>
      {extraActiveCount > 0 && (
        <p className="mt-4 text-sm text-[#fda4af]">Warning: {extraActiveCount + 1} active voice configs exist — BeeLert reads an arbitrary active row. Pause the extras below or in the DB.</p>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className="panel p-6">
          <h2 className="font-display text-2xl font-bold text-white">{config ? "Bot config (active row)" : "No config row yet — create one"}</h2>
          {loading ? (
            <p className="mt-5 text-sm text-muted">Loading config...</p>
          ) : (
            <form onSubmit={saveConfig} className="mt-5 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Main server ID" name="mainServerId" defaultValue={config?.main_server_id || ""} placeholder="Discord server snowflake" />
                <Field label="Clan server ID" name="clanServerId" defaultValue={config?.clan_server_id || ""} placeholder="Discord server snowflake" />
              </div>
              <Field label="Voice report server ID" name="voiceReportServerId" defaultValue={config?.voice_report_server_id || ""} placeholder="Falls back to Clan server ID when empty" hint="BeeLert prefers this over Clan server ID for the voice report." />
              <Field label="Report channel ID (not used by bot)" name="reportChannelId" defaultValue={config?.report_channel_id || ""} placeholder="Ignored — reports go to the meeting summary channel" hint="Kept for reference only: BeeLert ignores this column (features/voiceMonitor/config.js)." />
              <Field label="Report cron (bot timezone)" name="cronSchedule" defaultValue={config?.cron_schedule || "0 23 * * *"} placeholder="0 23 * * *" hint="Default 0 23 * * * = daily 23:00." />
              <div className="grid gap-4 sm:grid-cols-2">
                {CLAN_FIELDS.map((f) => (
                  <Field key={f.name} label={f.label} name={f.name} defaultValue={config?.[f.key] || ""} placeholder="Voice channel snowflake" />
                ))}
              </div>
              <div>
                <label htmlFor="voiceConfigActive" className="label">Status</label>
                <select id="voiceConfigActive" name="isActive" className="input !w-auto" defaultValue={config && !config.is_active ? "false" : "true"}>
                  <option value="true">Active</option>
                  <option value="false">Paused (bot uses env defaults)</option>
                </select>
              </div>
              <button type="submit" className="btn btn-primary">{config ? "Save config" : "Create config"}</button>
            </form>
          )}
        </section>

        <div className="space-y-6">
          <section className="panel p-6">
            <h2 className="font-display text-2xl font-bold text-white">Daily reports</h2>
            <p className="mt-2 text-sm text-muted">Read-only — written by BeeLert after each 23:00 IST report.</p>
            <div className="mt-5 space-y-2">
              {reports.length === 0 ? (
                <p className="text-sm text-muted">No reports yet.</p>
              ) : (
                reports.map((r) => (
                  <div key={r.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-[#141c28] px-4 py-3 text-sm">
                    <span className="font-semibold text-white">{formatYmd(r.report_date)}</span>
                    <span className="text-muted">{r.active_members} members · {r.total_sessions} sessions · {formatDuration(r.total_duration_seconds)}</span>
                    <span className={r.status === "sent" ? "badge badge-success" : r.status === "failed" ? "badge badge-danger" : "badge badge-muted"}>{r.status}</span>
                  </div>
                ))
              )}
            </div>
          </section>

          <section className="panel p-6">
            <h2 className="font-display text-2xl font-bold text-white">Recent voice sessions</h2>
            <p className="mt-2 text-sm text-muted">Read-only — written by BeeLert when members leave a tracked channel.</p>
            <div className="mt-5 space-y-2">
              {sessions.length === 0 ? (
                <p className="text-sm text-muted">No sessions yet.</p>
              ) : (
                sessions.map((s) => (
                  <div key={s.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-[#141c28] px-4 py-3 text-sm">
                    <span className="font-semibold text-white">{s.display_name || s.discord_user_id}</span>
                    <span className="text-muted">{s.clan_name} · {s.channel_name || "—"} · {s.session_date}</span>
                    <span className="badge badge-muted">{formatDuration(s.duration_seconds)}</span>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
