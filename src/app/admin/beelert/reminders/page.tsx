"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { getSupabaseBrowserClient } from "@/lib/supabase-browser";

type DailyReminder = {
  id: string;
  user_id: string;
  time: string;
  custom_message: string | null;
  is_active: boolean;
  updated_at: string;
};

// Read-only oversight of personal DM reminders. Members manage their own
// reminder in Discord DM (!reminder / !pause / !stop) — Captain cannot
// edit rows here, only see that the feature is being used.
export default function AdminBeeLertRemindersPage() {
  const [reminders, setReminders] = useState<DailyReminder[]>([]);
  // Discord user ID -> Auraa member (users.discord_user_id, migration 08),
  // so each reminder shows the person's name instead of a bare snowflake.
  const [nameByDiscordId, setNameByDiscordId] = useState<Record<string, { name: string; handle: string }>>({});
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  const load = useCallback(async () => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    setLoading(true);
    const { data } = await supabase
      .from("daily_reminders")
      .select("id, user_id, time, custom_message, is_active, updated_at")
      .order("is_active", { ascending: false })
      .order("time", { ascending: true })
      .limit(200);
    const rows = (data || []) as DailyReminder[];
    setReminders(rows);
    const ids = [...new Set(rows.map((r) => r.user_id).filter(Boolean))];
    if (ids.length) {
      const { data: people } = await supabase
        .from("users")
        .select("discord_user_id, display_name, handle")
        .in("discord_user_id", ids);
      if (people) {
        const map: Record<string, { name: string; handle: string }> = {};
        for (const p of people as { discord_user_id: string | null; display_name: string | null; handle: string | null }[]) {
          if (p.discord_user_id) map[p.discord_user_id] = { name: p.display_name || "", handle: p.handle || "" };
        }
        setNameByDiscordId(map);
      }
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time load on mount
    load();
  }, [load]);

  const q = search.trim().toLowerCase();
  const visible = q
    ? reminders.filter((r) => {
        const person = nameByDiscordId[r.user_id];
        return (
          r.user_id.includes(q) ||
          (r.custom_message || "").toLowerCase().includes(q) ||
          (person?.name || "").toLowerCase().includes(q) ||
          (person?.handle || "").toLowerCase().includes(q)
        );
      })
    : reminders;
  const activeCount = reminders.filter((r) => r.is_active).length;

  return (
    <main className="container-shell py-10 sm:py-14">
      <p className="section-kicker">Captain Basher · BeeLert</p>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl font-bold text-white">Personal Reminders</h1>
          <p className="mt-3 max-w-2xl text-muted">
            Daily DM reminders members set themselves in Discord (<span className="font-semibold text-white">!reminder</span>).
            Read-only here — members pause, change, or stop their own reminder in DM.
          </p>
        </div>
        <Link href="/admin/beelert" className="btn btn-secondary">BeeLert DB hub</Link>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by name, Discord ID, or message..."
          className="input max-w-md"
          aria-label="Search reminders"
        />
        <span className="badge badge-muted">{activeCount} active · {reminders.length} total (max 200 shown)</span>
      </div>

      <section className="panel mt-6 p-6">
        <h2 className="font-display text-2xl font-bold text-white">Reminders ({visible.length})</h2>
        <div className="mt-5 space-y-3">
          {loading ? (
            <p className="text-sm text-muted">Loading reminders...</p>
          ) : visible.length === 0 ? (
            <p className="text-sm text-muted">No reminders match.</p>
          ) : (
            visible.map((r) => {
              const person = nameByDiscordId[r.user_id];
              return (
                <div key={r.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-[#141c28] px-4 py-3 text-sm">
                  <div className="min-w-0">
                    {person?.name ? (
                      <>
                        <span className="font-semibold text-white">{person.name}</span>
                        <span className="text-muted"> @{person.handle} · Discord {r.user_id}</span>
                      </>
                    ) : (
                      <span className="font-semibold text-white">{r.user_id}</span>
                    )}
                    <span className="text-muted"> · {r.time} IST</span>
                    {r.custom_message && <span className="text-muted"> · “{r.custom_message}”</span>}
                  </div>
                  <span className={r.is_active ? "badge badge-success" : "badge badge-muted"}>{r.is_active ? "Active" : "Paused"}</span>
                </div>
              );
            })
          )}
        </div>
      </section>
    </main>
  );
}
