"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { getSupabaseBrowserClient } from "@/lib/supabase-browser";
import { formatDate } from "@/components/ui";
import { formatDuration } from "@/lib/beelert-admin";

type Meeting = {
  id: string;
  title: string;
  voice_channel_name: string;
  status: string;
  scheduled_start_at: string;
  scheduled_end_at: string;
  started_at: string | null;
  ended_at: string | null;
};

type Session = {
  meeting_id: string;
  discord_user_id: string;
  display_name: string;
  username: string;
  duration_seconds: number | null;
};

const STATUS_BADGE: Record<string, string> = {
  scheduled: "badge badge-muted",
  active: "badge badge-warning",
  extended: "badge badge-warning",
  completed: "badge badge-success",
  cancelled: "badge badge-danger",
};

function formatTime(iso: string): string {
  return new Date(iso).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", hour: "numeric", minute: "2-digit", hour12: true });
}

// Read-only oversight of Discord-scheduled meetings. Members schedule via
// the panel/modal/wizard in Discord; BeeLert writes rows + attendance here.
export default function AdminBeeLertMeetingsPage() {
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const load = useCallback(async () => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    setLoading(true);
    const { data } = await supabase
      .from("meetings")
      .select("id, title, voice_channel_name, status, scheduled_start_at, scheduled_end_at, started_at, ended_at")
      .order("scheduled_start_at", { ascending: false })
      .limit(30);
    const rows = (data || []) as Meeting[];
    setMeetings(rows);
    if (rows.length) {
      const { data: sess } = await supabase
        .from("meeting_attendance_sessions")
        .select("meeting_id, discord_user_id, display_name, username, duration_seconds")
        .in("meeting_id", rows.map((m) => m.id));
      if (sess) setSessions(sess as Session[]);
    } else {
      setSessions([]);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time load on mount
    load();
  }, [load]);

  const attendanceByMeeting = useMemo(() => {
    const map = new Map<string, Map<string, { name: string; seconds: number }>>();
    for (const s of sessions) {
      const byUser = map.get(s.meeting_id) || new Map();
      const cur = byUser.get(s.discord_user_id) || { name: s.display_name || s.username || s.discord_user_id, seconds: 0 };
      cur.seconds += Number(s.duration_seconds) || 0;
      byUser.set(s.discord_user_id, cur);
      map.set(s.meeting_id, byUser);
    }
    return map;
  }, [sessions]);

  return (
    <main className="container-shell py-10 sm:py-14">
      <p className="section-kicker">Captain Basher · BeeLert</p>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl font-bold text-white">Meetings &amp; Attendance</h1>
          <p className="mt-3 max-w-2xl text-muted">
            Meetings scheduled in Discord (voice events) and who attended, with duration vs the scheduled
            window. Read-only here — scheduling and cancelling happen in Discord.
          </p>
        </div>
        <Link href="/admin/beelert" className="btn btn-secondary">BeeLert DB hub</Link>
      </div>

      <section className="panel mt-8 p-6">
        <h2 className="font-display text-2xl font-bold text-white">Recent meetings ({meetings.length})</h2>
        <div className="mt-5 space-y-4">
          {loading ? (
            <p className="text-sm text-muted">Loading meetings...</p>
          ) : meetings.length === 0 ? (
            <p className="text-sm text-muted">No meetings recorded yet. They appear here once someone schedules one in Discord.</p>
          ) : (
            meetings.map((m) => {
              const attendees = [...(attendanceByMeeting.get(m.id)?.entries() || [])]
                .map(([userId, a]) => ({ userId, ...a }))
                .sort((a, b) => b.seconds - a.seconds);
              const scheduledSecs = Math.max(0, Math.floor((Date.parse(m.scheduled_end_at) - Date.parse(m.scheduled_start_at)) / 1000));
              const expanded = expandedId === m.id;
              return (
                <div key={m.id} className="rounded-xl border border-line bg-[#141c28] p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold text-white">{m.title}</p>
                      <p className="mt-1 text-xs text-muted">
                        {formatDate(m.scheduled_start_at)} · {formatTime(m.scheduled_start_at)} – {formatTime(m.scheduled_end_at)} IST
                        {m.voice_channel_name ? ` · ${m.voice_channel_name}` : ""} · scheduled {formatDuration(scheduledSecs)}
                      </p>
                      <p className="mt-1 text-xs text-muted">{attendees.length} attendee(s)</p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <span className={STATUS_BADGE[m.status] || "badge badge-muted"}>{m.status}</span>
                      {attendees.length > 0 && (
                        <button type="button" className="btn btn-ghost !py-1.5 text-xs" onClick={() => setExpandedId(expanded ? null : m.id)}>
                          {expanded ? "Hide" : "Attendance"}
                        </button>
                      )}
                    </div>
                  </div>
                  {expanded && (
                    <div className="mt-4 space-y-2 border-t border-line pt-4">
                      {attendees.map((a) => {
                        const pct = scheduledSecs > 0 ? Math.min(100, Math.round((a.seconds / scheduledSecs) * 100)) : null;
                        return (
                          <div key={a.userId} className="flex flex-wrap items-center justify-between gap-2 text-sm">
                            <span className="font-semibold text-white">{a.name}</span>
                            <span className="text-muted">{formatDuration(a.seconds)}{pct !== null ? ` · ${pct}% of scheduled` : ""}</span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </section>
    </main>
  );
}
