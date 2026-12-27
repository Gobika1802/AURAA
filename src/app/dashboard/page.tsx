"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useMyProfile } from "@/lib/use-profile";
import { formatDate } from "@/components/ui";
import { ROLE_DESCRIPTIONS, ROLE_LABELS } from "@/lib/dashboard-data";

type ClanEventRow = { id: string; title: string; event_date: string | null; location: string | null };
type RegistrationRow = { id: string; event: { title: string; event_date: string | null } | null };

export default function DashboardOverviewPage() {
  const { supabase, profile, loading } = useMyProfile();
  // Roles are DB-only: users.role (migrations 13+14).
  const isCaptain = Boolean(profile && profile.role === "CAPTAIN");
  const isMember = Boolean(profile && profile.role === "MEMBER");
  const [counts, setCounts] = useState({ projects: 0, pending: 0, inProgress: 0, completed: 0, certificates: 0 });
  const [pendingTasks, setPendingTasks] = useState<{ id: string; title: string }[]>([]);
  const [events, setEvents] = useState<ClanEventRow[]>([]);
  const [registrations, setRegistrations] = useState<RegistrationRow[]>([]);

  useEffect(() => {
    if (!supabase || !profile) return;
    let cancelled = false;
    (async () => {
      // MEMBER (partner clan): event registration only, no personal workspace queries.
      if (profile.role === "MEMBER") {
        const [regs, evts] = await Promise.all([
          supabase.from("event_participations").select("id, event:clan_events(title, event_date)").eq("user_id", profile.id).order("created_at", { ascending: false }),
          supabase.from("clan_events").select("id, title, event_date, location").order("event_date", { ascending: true, nullsFirst: false }).limit(3),
        ]);
        if (cancelled) return;
        setRegistrations((regs.data as unknown as RegistrationRow[] | null) || []);
        if (evts.data) setEvents(evts.data as ClanEventRow[]);
        return;
      }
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

  const workspaceLabel = isCaptain
    ? "Captain Basher Dashboard"
    : profile?.role === "BASHER"
      ? "Basher Dashboard"
      : profile?.role === "MEMBER"
        ? "Member Dashboard"
        : "Guest Workspace";

  const cards = isMember
    ? [
        { label: "My event registrations", value: registrations.length, href: "/events", note: "Events you signed up for" },
        { label: "Upcoming events", value: events.length, href: "/events", note: "Open events to register" },
      ]
    : [
        { label: "Projects", value: counts.projects, href: "/dashboard/projects", note: "Your showcased work" },
        { label: "Pending tasks", value: counts.pending, href: "/dashboard/tasks", note: `${counts.inProgress} in progress` },
        { label: "Completed tasks", value: counts.completed, href: "/dashboard/tasks", note: "Finished items" },
        { label: "Certificates", value: counts.certificates, href: "/dashboard/certificates", note: "Private records" },
      ];

  return (
    <main className="py-2">
      <p className="section-kicker">{workspaceLabel}</p>
      <h1 className="font-display text-4xl font-bold text-white">
        Welcome{profile ? `, ${profile.display_name.split(" ")[0]}` : ""}
      </h1>
      <p className="mt-3 leading-7 text-muted">
        {isMember
          ? "Your partner-clan space: register for clan events and track what you've signed up for."
          : "This is your private space. Only you can see and manage your personal data here."}
      </p>
      {profile && (
        <p className="mt-3 max-w-2xl text-sm leading-6 text-muted">
          <span className="badge badge-accent mr-2">{ROLE_LABELS[profile.role] ?? profile.role}</span>
          {ROLE_DESCRIPTIONS[profile.role] ?? ""}
          {profile.role === "MEMBER" && profile.origin_clan ? ` Home clan: ${profile.origin_clan}.` : ""}
          {profile.role === "GUEST" && (
            <> Want event access or clan membership? <Link href="/join" className="font-semibold text-accent hover:underline">Apply to join</Link> — the Captain upgrades accounts from there.</>
          )}
        </p>
      )}

      {isCaptain && (
        <div className="panel mt-6 flex flex-wrap items-center justify-between gap-4 p-5">
          <div>
            <p className="font-display text-lg font-bold text-white">Festival dates</p>
            <p className="mt-1 text-sm text-muted">Add or edit festival dates — BeeLert greets from this table daily at 08:00 IST.</p>
          </div>
          <Link href="/admin/festivals" className="btn btn-primary">Manage festivals</Link>
        </div>
      )}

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
                <span className="badge badge-accent ml-auto">{ROLE_LABELS[profile.role] ?? profile.role}</span>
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
          {isMember ? (
            <>
              <div className="flex items-center justify-between gap-4">
                <h2 className="font-display text-2xl font-bold text-white">My event registrations</h2>
                <Link href="/events" className="text-sm font-semibold text-accent hover:underline">Register</Link>
              </div>
              <div className="mt-5 space-y-3">
                {registrations.length === 0 ? (
                  <p className="py-4 text-sm text-muted">No registrations yet. Open an event and tap Register.</p>
                ) : (
                  registrations.map((r) => (
                    <div key={r.id} className="rounded-xl border border-line bg-[#141c28] p-4">
                      <p className="font-semibold text-white">{r.event?.title || "Clan event"}</p>
                      <p className="mt-1 text-xs text-muted">{r.event?.event_date ? formatDate(r.event.event_date) : "Date TBA"}</p>
                    </div>
                  ))
                )}
              </div>
            </>
          ) : (
            <>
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
            </>
          )}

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
