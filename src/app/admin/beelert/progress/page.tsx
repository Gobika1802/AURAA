"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { getSupabaseBrowserClient } from "@/lib/supabase-browser";
import { Field, TextareaField, FormMessage, type ClientFormState } from "@/components/ui";
import { BEELERT_WRITE_HINT, isValidHHMM, parseIdList, todayIst } from "@/lib/beelert-admin";

type ProgressPair = {
  id: string;
  is_active: boolean;
  community_server_id: string;
  community_progress_channel_id: string;
  clan_server_id: string;
  clan_reminder_channel_id: string;
  tracked_members: string[];
  first_reminder_time: string;
  second_reminder_time: string;
  inactive_alert_time: string;
};

type ProgressUpdate = { discord_user_id: string; channel_id: string };
type ReminderLog = {
  id: string;
  discord_user_id: string;
  reminder_type: string;
  reminder_date: string;
  reminder_sent: boolean;
  progress_submitted: boolean;
};

function PairFields({ pair }: { pair?: ProgressPair }) {
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Community server ID" name="communityServerId" defaultValue={pair?.community_server_id || ""} placeholder="Discord server snowflake" />
        <Field label="Community progress channel ID" name="communityProgressChannelId" required defaultValue={pair?.community_progress_channel_id || ""} placeholder="Where members post progress" hint="Required — this channel defines the pair for the bot." />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Clan server ID" name="clanServerId" defaultValue={pair?.clan_server_id || ""} placeholder="Discord server snowflake" />
        <Field label="Clan reminder channel ID" name="clanReminderChannelId" defaultValue={pair?.clan_reminder_channel_id || ""} placeholder="Where inactive alerts post" />
      </div>
      <TextareaField
        label="Tracked members (Discord user IDs)"
        name="trackedMembers"
        rows={3}
        defaultValue={(pair?.tracked_members || []).join("\n")}
        placeholder={"One Discord user ID per line (or comma-separated)"}
        hint="Only these members get progress reminders and are checked daily."
      />
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="1st reminder (IST)" name="firstReminderTime" type="time" defaultValue={pair?.first_reminder_time || "21:00"} />
        <Field label="2nd reminder (IST)" name="secondReminderTime" type="time" defaultValue={pair?.second_reminder_time || "23:00"} />
        <Field label="Inactive alert (IST)" name="inactiveReminderTime" type="time" defaultValue={pair?.inactive_alert_time || "10:00"} hint="Next-day alert in the clan channel." />
      </div>
      <div>
        <label htmlFor={`pairActive-${pair?.id || "new"}`} className="label">Status</label>
        <select id={`pairActive-${pair?.id || "new"}`} name="isActive" className="input !w-auto" defaultValue={pair && !pair.is_active ? "false" : "true"}>
          <option value="true">Active</option>
          <option value="false">Paused</option>
        </select>
      </div>
    </div>
  );
}

function rowFromForm(fd: FormData): { row?: Record<string, unknown>; error?: string } {
  const times = {
    first_reminder_time: String(fd.get("firstReminderTime") || "").trim(),
    second_reminder_time: String(fd.get("secondReminderTime") || "").trim(),
    inactive_alert_time: String(fd.get("inactiveReminderTime") || "").trim(),
  };
  for (const [label, v] of Object.entries(times)) {
    if (!isValidHHMM(v)) return { error: `${label.replaceAll("_", " ")} must be HH:MM (24h), got "${v}".` };
  }
  if (!String(fd.get("communityProgressChannelId") || "").trim()) {
    return { error: "Community progress channel ID is required." };
  }
  return {
    row: {
      community_server_id: String(fd.get("communityServerId") || "").trim(),
      community_progress_channel_id: String(fd.get("communityProgressChannelId") || "").trim(),
      clan_server_id: String(fd.get("clanServerId") || "").trim(),
      clan_reminder_channel_id: String(fd.get("clanReminderChannelId") || "").trim(),
      tracked_members: parseIdList(String(fd.get("trackedMembers") || "")),
      ...times,
      is_active: String(fd.get("isActive") || "true") === "true",
    },
  };
}

export default function AdminBeeLertProgressPage() {
  const [pairs, setPairs] = useState<ProgressPair[]>([]);
  const [todayUpdates, setTodayUpdates] = useState<ProgressUpdate[]>([]);
  const [logs, setLogs] = useState<ReminderLog[]>([]);
  const [state, setState] = useState<ClientFormState>({ ok: false, message: "" });
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<ProgressPair | null>(null);
  const today = todayIst();

  const load = useCallback(async () => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    setLoading(true);
    const [cfg, updates, logRows] = await Promise.all([
      supabase.from("progress_reminder_config").select("*").order("created_at", { ascending: true }),
      supabase.from("progress_updates").select("discord_user_id, channel_id").eq("update_date", today),
      supabase.from("progress_reminder_logs").select("id, discord_user_id, reminder_type, reminder_date, reminder_sent, progress_submitted").order("reminder_date", { ascending: false }).limit(20),
    ]);
    if (cfg.data) setPairs(cfg.data as ProgressPair[]);
    if (updates.data) setTodayUpdates(updates.data as ProgressUpdate[]);
    if (logRows.data) setLogs(logRows.data as ReminderLog[]);
    setLoading(false);
  }, [today]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time load on mount
    load();
  }, [load]);

  async function createPair(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    const { row, error: formError } = rowFromForm(new FormData(e.currentTarget));
    if (formError || !row) { setState({ ok: false, message: formError || "Invalid form." }); return; }
    const { error } = await supabase.from("progress_reminder_config").insert(row);
    setState(error ? { ok: false, message: `Could not add pair: ${error.message}. ${BEELERT_WRITE_HINT}` } : { ok: true, message: "Pair added. BeeLert picks it up on its next config load / restart." });
    if (!error) { e.currentTarget.reset(); load(); }
  }

  async function saveEdit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!editing) return;
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    const { row, error: formError } = rowFromForm(new FormData(e.currentTarget));
    if (formError || !row) { setState({ ok: false, message: formError || "Invalid form." }); return; }
    const { error } = await supabase.from("progress_reminder_config").update(row).eq("id", editing.id);
    setState(error ? { ok: false, message: `Could not update pair: ${error.message}. ${BEELERT_WRITE_HINT}` } : { ok: true, message: "Pair updated." });
    if (!error) { setEditing(null); load(); }
  }

  async function deletePair(pair: ProgressPair) {
    if (!window.confirm(`Delete this progress-reminder pair (channel ${pair.community_progress_channel_id})? Tracked members will stop getting reminders from it.`)) return;
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    const { error } = await supabase.from("progress_reminder_config").delete().eq("id", pair.id);
    setState(error ? { ok: false, message: `Could not delete pair: ${error.message}. ${BEELERT_WRITE_HINT}` } : { ok: true, message: "Pair deleted." });
    if (!error) load();
  }

  function postedBy(discordId: string) {
    return todayUpdates.some((u) => u.discord_user_id === discordId);
  }
  const trackedAll = [...new Set(pairs.filter((p) => p.is_active).flatMap((p) => p.tracked_members || []))];

  return (
    <main className="container-shell py-10 sm:py-14">
      <p className="section-kicker">Captain Basher · BeeLert</p>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl font-bold text-white">Progress Reminder</h1>
          <p className="mt-3 max-w-2xl text-muted">
            Only Captain Basher can change these pairs. BeeLert reads them from this DB: members post in the
            community progress channel, and tracked members who have not posted get DM reminders at the
            configured IST times plus a next-day inactive alert in the clan channel.
          </p>
        </div>
        <Link href="/admin/beelert" className="btn btn-secondary">BeeLert DB hub</Link>
      </div>

      <div className="mt-8"><FormMessage state={state} /></div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className="panel p-6">
          <h2 className="font-display text-2xl font-bold text-white">Add pair</h2>
          <form onSubmit={createPair} className="mt-5">
            <PairFields />
            <button type="submit" className="btn btn-primary mt-5">Add pair</button>
          </form>
        </section>

        <section className="panel p-6">
          <h2 className="font-display text-2xl font-bold text-white">Today ({today} IST)</h2>
          <p className="mt-2 text-sm text-muted">Read-only — written by BeeLert when tracked members post.</p>
          <div className="mt-5 space-y-2">
            {trackedAll.length === 0 ? (
              <p className="text-sm text-muted">No tracked members in active pairs yet.</p>
            ) : (
              trackedAll.map((id) => (
                <div key={id} className="flex items-center justify-between gap-3 rounded-xl border border-line bg-[#141c28] px-4 py-3">
                  <span className="text-sm font-semibold text-white">{id}</span>
                  {postedBy(id) ? <span className="badge badge-success">Posted today</span> : <span className="badge badge-warning">Not posted</span>}
                </div>
              ))
            )}
          </div>

          <h3 className="mt-8 font-display text-xl font-bold text-white">Recent reminder log</h3>
          <div className="mt-4 space-y-2">
            {logs.length === 0 ? (
              <p className="text-sm text-muted">No reminder logs yet.</p>
            ) : (
              logs.map((log) => (
                <div key={log.id} className="rounded-xl border border-line bg-[#141c28] px-4 py-3 text-sm">
                  <span className="font-semibold text-white">{log.discord_user_id}</span>
                  <span className="text-muted"> · {log.reminder_type} · {log.reminder_date} · {log.reminder_sent ? "sent" : "not sent"}{log.progress_submitted ? " · already posted" : ""}</span>
                </div>
              ))
            )}
          </div>
        </section>
      </div>

      <section className="panel mt-6 p-6">
        <h2 className="font-display text-2xl font-bold text-white">Pairs ({pairs.length})</h2>
        <div className="mt-5 space-y-4">
          {loading ? (
            <p className="text-sm text-muted">Loading pairs...</p>
          ) : pairs.length === 0 ? (
            <p className="text-sm text-muted">No pairs in the database yet. Add the first one above.</p>
          ) : (
            pairs.map((pair) => (
              <div key={pair.id} className="rounded-xl border border-line bg-[#141c28] p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold text-white">Progress channel {pair.community_progress_channel_id}</p>
                    <p className="mt-1 text-xs text-muted">
                      Clan channel {pair.clan_reminder_channel_id || "—"} · {(pair.tracked_members || []).length} tracked ·{" "}
                      {pair.first_reminder_time} / {pair.second_reminder_time} · inactive {pair.inactive_alert_time}
                    </p>
                    {(pair.tracked_members || []).length > 0 && (
                      <p className="mt-1 text-xs text-muted">Tracked: {pair.tracked_members.join(", ")}</p>
                    )}
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className={pair.is_active ? "badge badge-success" : "badge badge-muted"}>{pair.is_active ? "Active" : "Paused"}</span>
                    <button type="button" className="btn btn-ghost !py-1.5 text-xs" onClick={() => setEditing(editing?.id === pair.id ? null : pair)}>Edit</button>
                    <button type="button" className="btn btn-danger !py-1.5 text-xs" onClick={() => deletePair(pair)}>Delete</button>
                  </div>
                </div>
                {editing?.id === pair.id && (
                  <form onSubmit={saveEdit} className="mt-4 border-t border-line pt-4">
                    <PairFields pair={pair} />
                    <div className="mt-4 flex gap-2">
                      <button type="submit" className="btn btn-primary !py-2 text-sm">Save changes</button>
                      <button type="button" className="btn btn-ghost text-sm" onClick={() => setEditing(null)}>Cancel</button>
                    </div>
                  </form>
                )}
              </div>
            ))
          )}
        </div>
      </section>
    </main>
  );
}
