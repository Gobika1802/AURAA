"use client";

import Link from "next/link";
import { useContext, useEffect, useState } from "react";
import { CaptainEmailContext } from "@/components/app-chrome";
import { useMyProfile } from "@/lib/use-profile";
import { formatDate } from "@/components/ui";

type ClanEventRow = { id: string; title: string; event_date: string | null; location: string | null };

export default function DashboardOverviewPage() {
  const { supabase, profile, loading } = useMyProfile();
  const captainEmail = useContext(CaptainEmailContext);
  const isCaptain = Boolean(
    profile &&
      ((captainEmail && profile.email.toLowerCase() === captainEmail.toLowerCase()) ||
        profile.role === "CAPTAIN" ||
        profile.handle === "basher"),
  );
  const [counts, setCounts] = useState({ projects: 0, pending: 0, inProgress: 0, completed: 0, certificates: 0 });
  const [pendingTasks, setPendingTasks] = useState<{ id: string; title: string }[]>([]);
  const [events, setEvents] = useState<ClanEventRow[]>([]);

  useEffect(() => {
    if (!supabase || !profile) return;
    let cancelled = false;
    (async () => {
      const [projects, tasks, certs, evts] = await Promise.all([
        supabase.from("projects").select("id", { count: "exact", head: true }).eq("user_id", profile.id),
        supabase.from("tasks").select("id, title, status").eq("user_id", profile.id).order("position", { ascending: true }),
        supabase.from("certificates").select("id", { count: "exact", head: true }).eq("user_id", profile.id),
        supabase.from("clan_events").select("id, title, event_date, location").order("event_date", { ascending: true, nullsFirst: false }).limit(3),
      ]);
      if (cancelled) return;
      const taskRows = (tasks.data as { id: string; title: string; status: string }[] | null) || [];
      setCounts({
        projects: projects.count ?? 0,
        pending: taskRows.filter((t) => t.status === "PENDING").length,
        inProgress: taskRows.filter((t) => t.status === "IN_PROGRESS").length,
        completed: taskRows.filter((t) => t.status === "COMPLETED").length,
        certificates: certs.count ?? 0,
      });
      setPendingTasks(taskRows.filter((t) => t.status === "PENDING").slice(0, 5));
      if (evts.data) setEvents(evts.data as ClanEventRow[]);
    })();
    return () => {
      cancelled = true;
    };
  }, [supabase, profile]);

  if (loading) return <p className="text-muted">Loading overview...</p>;

  const cards = [
    { label: "Projects", value: counts.projects, href: "/dashboard/projects", note: "Your showcased work" },
    { label: "Pending tasks", value: counts.pending, href: "/dashboard/tasks", note: `${counts.inProgress} in progress` },
    { label: "Completed tasks", value: counts.completed, href: "/dashboard/tasks", note: "Finished items" },
    { label: "Certificates", value: counts.certificates, href: "/dashboard/certificates", note: "Private records" },
  ];

  return (
    <main className="py-2">
      <p className="section-kicker">{isCaptain ? "Captain Basher Dashboard" : "Basher Dashboard"}</p>
      <h1 className="font-display text-4xl font-bold text-white">
        Welcome{profile ? `, ${profile.display_name.split(" ")[0]}` : ""}
      </h1>
      <p className="mt-3 leading-7 text-muted">This is your private space. Only you can see and manage your personal data here.</p>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => (
          <Link key={card.label} href={card.href} className="panel panel-hover block p-5">
            <p className="text-sm text-muted">{card.label}</p>
            <p className="mt-3 font-display text-4xl font-bold text-white">{card.value}</p>
            <p className="mt-2 text-sm text-accent">{card.note}</p>
          </Link>
        ))}
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <section className="panel p-6">
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-display text-2xl font-bold text-white">Your profile</h2>
            <Link href="/dashboard/profile" className="text-sm font-semibold text-accent hover:underline">Edit profile</Link>
          </div>
          {profile ? (
            <div className="mt-5 space-y-4 text-sm">
              <div className="flex items-center gap-4">
                <div className="flex h-14 w-14 items-center justify-center rounded-full border border-accent/20 bg-accent/15 font-display text-xl font-bold uppercase text-accent">
                  {profile.display_name.charAt(0)}
                </div>
                <div>
                  <p className="text-base font-semibold text-white">{profile.display_name}</p>
                  <p className="text-muted">@{profile.handle} · {profile.email}</p>
                </div>
                <span className="badge badge-accent ml-auto">{profile.role}</span>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-line bg-[#141c28] p-4">
                  <p className="text-muted">Discord</p>
                  <p className="mt-1 font-semibold text-white">{profile.discord_username || "Not linked"}</p>
                </div>
                <div className="rounded-xl border border-line bg-[#141c28] p-4">
                  <p className="text-muted">Duolingo</p>
                  <p className="mt-1 font-semibold text-white">{profile.duolingo_username || "Not linked"}</p>
                </div>
                <div className="rounded-xl border border-line bg-[#141c28] p-4">
                  <p className="text-muted">Current streak</p>
                  <p className="mt-1 font-semibold text-white">
                    {profile.current_streak > 0 ? `${profile.current_streak} ${profile.streak_kind || "days"}` : "No streak data"}
                  </p>
                </div>
                <div className="rounded-xl border border-line bg-[#141c28] p-4">
                  <p className="text-muted">Domain / League</p>
                  <p className="mt-1 font-semibold text-white">
                    {profile.domain ? `${profile.domain}${profile.domain_branch ? ` · ${profile.domain_branch}` : ""}` : profile.league || "Not set"}
                  </p>
                </div>
              </div>
              <p className="text-xs text-muted">Member since {formatDate(profile.joined_at)}</p>
            </div>
          ) : (
            <p className="mt-5 text-sm leading-6 text-muted">
              Profile row not found yet. Apply the dashboard Supabase migration (users insert policy), then refresh — it will be created automatically.
            </p>
          )}
        </section>

        <section className="panel p-6">
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-display text-2xl font-bold text-white">Pending tasks</h2>
            <Link href="/dashboard/tasks" className="text-sm font-semibold text-accent hover:underline">Open board</Link>
          </div>
          <div className="mt-5 space-y-3">
            {pendingTasks.length === 0 ? (
              <p className="py-4 text-sm text-muted">No pending tasks. You&apos;re clear.</p>
            ) : (
              pendingTasks.map((t) => (
                <div key={t.id} className="rounded-xl border border-line bg-[#141c28] p-4">
                  <p className="font-semibold text-white">{t.title}</p>
                </div>
              ))
            )}
          </div>

          <h3 className="mt-8 font-display text-xl font-bold text-white">Upcoming clan events</h3>
          <div className="mt-4 space-y-3">
            {events.length === 0 ? (
              <p className="text-sm text-muted">No clan events posted yet.</p>
            ) : (
              events.map((ev) => (
                <Link key={ev.id} href="/events" className="block rounded-xl border border-line bg-[#141c28] p-4">
                  <p className="font-semibold text-white">{ev.title}</p>
                  <p className="mt-1 text-sm text-muted">{formatDate(ev.event_date)}{ev.location ? ` · ${ev.location}` : ""}</p>
                </Link>
              ))
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
