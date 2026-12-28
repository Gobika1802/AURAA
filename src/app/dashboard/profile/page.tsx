"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useMyProfile } from "@/lib/use-profile";
import { Field, TextareaField, FormMessage, formatDate, type ClientFormState } from "@/components/ui";
import { ROLE_DESCRIPTIONS, ROLE_LABELS } from "@/lib/dashboard-data";

type ProjectRow = { id: string; title: string; description: string; link: string; completion_date: string | null };
type ParticipationRow = {
  id: string;
  work_summary: string;
  project_title: string;
  project_link: string;
  event: { title: string; event_date: string | null } | null;
};

export default function ProfilePage() {
  const { supabase, profile, setProfile, loading, reload } = useMyProfile();
  const [state, setState] = useState<ClientFormState>({ ok: false, message: "" });
  const [projects, setProjects] = useState<ProjectRow[]>([]);
  const [participations, setParticipations] = useState<ParticipationRow[]>([]);

  useEffect(() => {
    if (!supabase || !profile) return;
    let cancelled = false;
    (async () => {
      const [proj, parts] = await Promise.all([
        supabase.from("projects").select("id, title, description, link, completion_date").eq("user_id", profile.id).order("created_at", { ascending: false }),
        supabase.from("event_participations").select("id, work_summary, project_title, project_link, event:clan_events(title, event_date)").eq("user_id", profile.id).order("created_at", { ascending: false }),
      ]);
      if (cancelled) return;
      if (proj.data) setProjects(proj.data as ProjectRow[]);
      if (parts.data) setParticipations(parts.data as unknown as ParticipationRow[]);
    })();
    return () => {
      cancelled = true;
    };
  }, [supabase, profile]);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!supabase || !profile) return;
    const fd = new FormData(e.currentTarget);
    const streakRaw = String(fd.get("currentStreak") || "").trim();
    const streak = streakRaw ? Number(streakRaw) : 0;
    if (Number.isNaN(streak) || streak < 0) {
      setState({ ok: false, message: "Streak must be a valid non-negative number." });
      return;
    }
    const league = String(fd.get("league") || "").trim();
    const leagueTier = String(fd.get("leagueTier") || "").trim();
    const streakKind = String(fd.get("streakKind") || "").trim();

    const { error, data } = await supabase
      .from("users")
      .update({
        display_name: String(fd.get("displayName") || "").trim(),
        bio: String(fd.get("bio") || "").trim(),
        avatar_url: String(fd.get("avatarUrl") || "").trim(),
        birthday_pic_url: String(fd.get("birthdayPicUrl") || "").trim(),
        clan_achievements: String(fd.get("clanAchievements") || "").trim(),
        discord_username: String(fd.get("discordUsername") || "").trim(),
        duolingo_username: String(fd.get("duolingoUsername") || "").trim(),
        current_streak: Math.floor(streak),
        streak_kind: streakKind,
        league,
        league_tier: leagueTier,
        ...(profile.role === "MEMBER" ? { origin_clan: String(fd.get("originClan") || "").trim() } : {}),
        league_updated_at: league || leagueTier || streak > 0 || streakKind ? new Date().toISOString() : null,
      })
      .eq("id", profile.id)
      .select("*")
      .maybeSingle();

    if (error) {
      setState({ ok: false, message: `Could not save: ${error.message} (apply the dashboard migration if this persists)` });
      return;
    }
    if (data) setProfile(data);
    setState({ ok: true, message: "Profile saved." });
    reload();
  }

  if (loading) return <p className="text-muted">Loading profile...</p>;
  if (!profile) {
    return (
      <main className="py-2">
        <h1 className="font-display text-4xl font-bold text-white">Your profile</h1>
        <p className="mt-4 max-w-xl leading-7 text-muted">
          Profile row not found. Run the Supabase dashboard migration (users insert policy), then refresh this page — your profile row will be created automatically.
        </p>
      </main>
    );
  }

  const hasStreakOrLeague = profile.current_streak > 0 || Boolean(profile.league || profile.league_tier || profile.streak_kind);

  return (
    <main className="py-2">
      <p className="section-kicker">Dashboard</p>
      <h1 className="font-display text-4xl font-bold text-white">Your profile</h1>
      <p className="mt-3 leading-7 text-muted">Your personal details, achievements, and contributions. Private to your account.</p>

      <div className="mt-8 grid gap-6 lg:grid-cols-[0.95fr_1.05fr]">
        <div className="space-y-6">
          <section className="panel p-6">
            <div className="flex items-center gap-4">
              <div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-full border border-accent/20 bg-accent/15 font-display text-2xl font-bold uppercase text-accent">
                {profile.avatar_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={profile.avatar_url} alt={profile.display_name} className="h-full w-full object-cover" />
                ) : (
                  profile.display_name.charAt(0)
                )}
              </div>
              <div>
                <p className="font-display text-2xl font-bold text-white">{profile.display_name}</p>
                <p className="text-sm text-muted">@{profile.handle}</p>
                <p className="text-sm text-muted">{profile.email}</p>
              </div>
              <span className="badge badge-accent ml-auto">{ROLE_LABELS[profile.role] ?? profile.role}</span>
            </div>
            <p className="mt-3 text-sm leading-6 text-muted">
              {ROLE_DESCRIPTIONS[profile.role] ?? ""}
              {profile.role === "MEMBER" && profile.origin_clan ? ` Home clan: ${profile.origin_clan}.` : ""}
            </p>

            {profile.bio && <p className="mt-5 whitespace-pre-wrap text-sm leading-7 text-[#dbe4f0]">{profile.bio}</p>}

            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-line bg-[#141c28] p-4">
                <p className="text-xs uppercase tracking-wide text-muted">Discord</p>
                <p className="mt-1 font-semibold text-white">{profile.discord_username || "Not linked"}</p>
              </div>
              <div className="rounded-xl border border-line bg-[#141c28] p-4">
                <p className="text-xs uppercase tracking-wide text-muted">Duolingo</p>
                <p className="mt-1 font-semibold text-white">{profile.duolingo_username || "Not linked"}</p>
              </div>
              <div className="rounded-xl border border-line bg-[#141c28] p-4">
                <p className="text-xs uppercase tracking-wide text-muted">Domain / Branch</p>
                <p className="mt-1 font-semibold text-white">{profile.domain ? `${profile.domain}${profile.domain_branch ? ` · ${profile.domain_branch}` : ""}` : "Not chosen — see Roadmap"}</p>
              </div>
              <div className="rounded-xl border border-line bg-[#141c28] p-4">
                <p className="text-xs uppercase tracking-wide text-muted">Member since</p>
                <p className="mt-1 font-semibold text-white">{formatDate(profile.joined_at)}</p>
              </div>
            </div>

            <div className="mt-4">
              <p className="mb-2 text-xs uppercase tracking-wide text-muted">Clan achievements</p>
              <div className="rounded-xl border border-line bg-[#141c28] p-4">
                {profile.clan_achievements ? (
                  <p className="whitespace-pre-wrap text-sm leading-7 text-[#dbe4f0]">{profile.clan_achievements}</p>
                ) : (
                  <p className="text-sm text-muted">No achievements added yet.</p>
                )}
              </div>
            </div>

            <div className="mt-4">
              <p className="mb-2 text-xs uppercase tracking-wide text-muted">Streak &amp; league</p>
              {hasStreakOrLeague ? (
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-xl border border-line bg-[#141c28] p-4">
                    <p className="text-sm text-muted">Current streak</p>
                    <p className="mt-1 font-semibold text-white">
                      {profile.current_streak > 0 ? `${profile.current_streak} ${profile.streak_kind || "days"}` : "—"}
                    </p>
                  </div>
                  <div className="rounded-xl border border-line bg-[#141c28] p-4">
                    <p className="text-sm text-muted">League</p>
                    <p className="mt-1 font-semibold text-white">
                      {profile.league ? `${profile.league}${profile.league_tier ? ` · ${profile.league_tier}` : ""}` : "—"}
                    </p>
                    {profile.league_updated_at && <p className="mt-1 text-xs text-muted">Updated {formatDate(profile.league_updated_at)}</p>}
                  </div>
                </div>
              ) : (
                <div className="rounded-xl border border-line bg-[#141c28] p-4 text-sm text-muted">
                  No streak or league data yet. Add them in the form.
                </div>
              )}
            </div>
          </section>

          {profile.role !== "MEMBER" && (
          <section className="panel p-6">
            <div className="flex items-center justify-between gap-4">
              <h2 className="font-display text-2xl font-bold text-white">Your projects</h2>
              <Link href="/dashboard/projects" className="text-sm font-semibold text-accent hover:underline">Manage</Link>
            </div>
            <div className="mt-5 space-y-3">
              {projects.length === 0 ? (
                <p className="text-sm text-muted">No projects yet. <Link href="/dashboard/projects" className="text-accent hover:underline">Add one</Link>.</p>
              ) : (
                projects.map((p) => (
                  <div key={p.id} className="rounded-xl border border-line bg-[#141c28] p-4">
                    <p className="font-semibold text-white">{p.title}</p>
                    {p.description && <p className="mt-1 text-sm leading-6 text-muted">{p.description}</p>}
                    {p.link && (
                      <a href={p.link} target="_blank" rel="noreferrer noopener" className="mt-2 inline-block text-sm text-accent hover:underline">View link ↗</a>
                    )}
                  </div>
                ))
              )}
            </div>
          </section>
          )}

          <section className="panel p-6">
            <h2 className="font-display text-2xl font-bold text-white">Event contributions</h2>
            <p className="mt-2 text-sm text-muted">Events you registered for and the work you submitted for them. <Link href="/events" className="text-accent hover:underline">Manage registrations</Link></p>
            <div className="mt-5 space-y-3">
              {participations.length === 0 ? (
                <p className="text-sm text-muted">No event contributions recorded yet.</p>
              ) : (
                participations.map((p) => (
                  <div key={p.id} className="rounded-xl border border-line bg-[#141c28] p-4">
                    <p className="font-semibold text-white">{p.event?.title || "Clan event"}</p>
                    <p className="mt-1 text-xs text-muted">{p.event?.event_date ? formatDate(p.event.event_date) : "Date TBA"}</p>
                    {p.project_title && <p className="mt-2 text-sm text-[#dbe4f0]"><span className="text-muted">Project:</span> {p.project_title}</p>}
                    {p.work_summary && <p className="mt-1 text-sm leading-6 text-muted">{p.work_summary}</p>}
                    {p.project_link && (
                      <a href={p.project_link} target="_blank" rel="noreferrer noopener" className="mt-2 inline-block text-sm text-accent hover:underline">Project link ↗</a>
                    )}
                  </div>
                ))
              )}
            </div>
          </section>
        </div>

        <form onSubmit={onSubmit} className="panel h-fit p-6 space-y-5">
          <h2 className="font-display text-2xl font-bold text-white">Edit profile</h2>
          <FormMessage state={state} />
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Display name" name="displayName" required defaultValue={profile.display_name} />
            <Field label="Avatar image URL" name="avatarUrl" defaultValue={profile.avatar_url} placeholder="https://..." />
          </div>
          <Field label="Birthday wish picture URL" name="birthdayPicUrl" defaultValue={profile.birthday_pic_url} placeholder="https://..." hint="This image will be attached to your birthday wish post." />
          <TextareaField label="Bio" name="bio" rows={4} defaultValue={profile.bio} placeholder="A bit about you..." />
          <TextareaField label="Clan achievements" name="clanAchievements" rows={4} defaultValue={profile.clan_achievements} placeholder="Awards, milestones, contributions..." />
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Discord username" name="discordUsername" defaultValue={profile.discord_username} placeholder="e.g. @yourname" />
            <Field label="Duolingo username" name="duolingoUsername" defaultValue={profile.duolingo_username} placeholder="Your Duolingo name" />
          </div>
          {profile.role === "MEMBER" && (
            <Field label="Home clan" name="originClan" defaultValue={profile.origin_clan ?? ""} placeholder="Your partner clan's name" hint="Shown with your event registrations so the Captain knows which clan you're from." />
          )}
          <div className="border-t border-line pt-5">
            <p className="mb-1 text-sm font-semibold text-white">Streak &amp; league</p>
            <p className="mb-4 text-sm text-muted">Shown on your profile when valid source data is available.</p>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Current streak" name="currentStreak" type="number" defaultValue={String(profile.current_streak ?? 0)} />
              <Field label="Streak type" name="streakKind" defaultValue={profile.streak_kind} placeholder="e.g. Duolingo days" />
              <Field label="League" name="league" defaultValue={profile.league} placeholder="e.g. Diamond" />
              <Field label="League tier / rank" name="leagueTier" defaultValue={profile.league_tier} placeholder="e.g. Top 10" />
            </div>
          </div>
          <button type="submit" className="btn btn-primary">Save profile</button>
        </form>
      </div>
    </main>
  );
}
