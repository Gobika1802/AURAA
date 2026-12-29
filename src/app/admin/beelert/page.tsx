"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { getSupabaseBrowserClient } from "@/lib/supabase-browser";

type Counts = {
  progressPairs: number | null;
  trackedMembers: number | null;
  welcomePictures: number | null;
  festivals: number | null;
  activeReminders: number | null;
  meetings: number | null;
};

// Captain hub for everything BeeLert v2 stores in this DB (migrations
// 07-10/17/18). Config pages are editable; bot-written data is read-only.
export default function AdminBeeLertPage() {
  const [counts, setCounts] = useState<Counts>({
    progressPairs: null,
    trackedMembers: null,
    welcomePictures: null,
    festivals: null,
    activeReminders: null,
    meetings: null,
  });
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    setLoading(true);
    const [pairs, tracked, pics, festivals, reminders, meetings] = await Promise.all([
      supabase.from("progress_reminder_config").select("id", { count: "exact", head: true }),
      supabase.from("progress_reminder_config").select("tracked_members").eq("is_active", true),
      supabase.from("welcome_pictures").select("id", { count: "exact", head: true }),
      supabase.from("festivals").select("id", { count: "exact", head: true }),
      supabase.from("daily_reminders").select("id", { count: "exact", head: true }).eq("is_active", true),
      supabase.from("meetings").select("id", { count: "exact", head: true }),
    ]);
    setCounts({
      progressPairs: pairs.count ?? null,
      trackedMembers: tracked.error
        ? null
        : ((tracked.data || []) as { tracked_members?: string[] }[]).reduce((n, r) => n + (Array.isArray(r.tracked_members) ? r.tracked_members.length : 0), 0),
      welcomePictures: pics.count ?? null,
      festivals: festivals.count ?? null,
      activeReminders: reminders.count ?? null,
      meetings: meetings.count ?? null,
    });
    setLoading(false);
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time load on mount
    load();
  }, [load]);

  const val = (n: number | null) => (loading ? "—" : n === null ? "—" : n);

  const cards = [
    {
      href: "/admin/beelert/progress",
      title: "Progress reminder",
      desc: "Pairs of community → clan channels, tracked Discord IDs, and reminder times. Plus who posted today.",
      stat: `${val(counts.progressPairs)} pair(s) · ${val(counts.trackedMembers)} tracked`,
      badge: "Editable",
    },
    {
      href: "/admin/beelert/voice",
      title: "Voice monitor",
      desc: "The 4 clan voice channels and daily report settings, plus recent voice sessions and report logs.",
      stat: "AURA · BELMONT · LUMINA · SHADASTRIA",
      badge: "Editable config",
    },
    {
      href: "/admin/beelert/welcome",
      title: "Welcome pictures",
      desc: "Images BeeLert rotates through when a new member joins the server.",
      stat: `${val(counts.welcomePictures)} picture(s)`,
      badge: "Editable",
    },
    {
      href: "/admin/festivals",
      title: "Festival wishes",
      desc: "Festival dates BeeLert greets on at 06:00 IST. Managed on the festivals page.",
      stat: `${val(counts.festivals)} festival(s)`,
      badge: "Existing page",
    },
    {
      href: "/admin/users",
      title: "Birthdays & Discord linking",
      desc: "Set each member's birthday and Discord user ID so BeeLert sends the 07:00 IST birthday wish.",
      stat: "users.birthday + discord_user_id",
      badge: "On Users & Roles",
    },
    {
      href: "/admin/beelert/reminders",
      title: "Personal reminders",
      desc: "Daily DM reminders members set themselves with !reminder in Discord. View-only here.",
      stat: `${val(counts.activeReminders)} active`,
      badge: "Read-only",
    },
    {
      href: "/admin/beelert/meetings",
      title: "Meetings & attendance",
      desc: "Meetings scheduled in Discord with attendance per member. View-only here.",
      stat: `${val(counts.meetings)} meeting(s)`,
      badge: "Read-only",
    },
  ];

  return (
    <main className="container-shell py-10 sm:py-14">
      <p className="section-kicker">Captain Basher</p>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl font-bold text-white">BeeLert Bot DB</h1>
          <p className="mt-3 max-w-2xl text-muted">
            BeeLert v2 runs on this same database. As Captain you can change its settings here — the bot reads
            these tables directly, no redeploy needed. Bot-written activity (reminders, meetings, voice
            sessions, progress posts) is view-only.
          </p>
        </div>
        <Link href="/admin" className="btn btn-secondary">Admin overview</Link>
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((card) => (
          <Link key={card.href} href={card.href} className="panel panel-hover block p-6">
            <div className="flex items-start justify-between gap-2">
              <h2 className="font-display text-xl font-bold text-white">{card.title}</h2>
              <span className="badge badge-muted shrink-0">{card.badge}</span>
            </div>
            <p className="mt-2 text-sm leading-6 text-muted">{card.desc}</p>
            <p className="mt-4 text-sm font-semibold text-accent">{card.stat}</p>
          </Link>
        ))}
      </div>
    </main>
  );
}
