"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { getSupabaseBrowserClient } from "@/lib/supabase-browser";
import { canRegisterForEvents, ensureProfile, type Profile } from "@/lib/dashboard-data";
import { FormMessage, type ClientFormState } from "@/components/ui";

type Participation = { work_summary: string; project_title: string; project_link: string };

// Self-registration for one clan event (own event_participations row).
// Allowed for CAPTAIN/BASHER/MEMBER (RLS: participations_self_* in migration
// 14); GUEST accounts see why they can't register yet. The Captain keeps the
// separate admin flow (/admin/events) to record/edit anyone's work.
export function EventRegister({ eventId }: { eventId: string }) {
  const router = useRouter();
  const [checked, setChecked] = useState(false);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [participation, setParticipation] = useState<Participation | null>(null);
  const [editing, setEditing] = useState(false);
  const [pending, setPending] = useState(false);
  const [state, setState] = useState<ClientFormState>({ ok: false, message: "" });

  const load = useCallback(async () => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setChecked(true);
      return;
    }
    const { data } = await supabase.auth.getSession();
    const user = data.session?.user;
    if (!user?.email) {
      setProfile(null);
      setChecked(true);
      return;
    }
    const row = await ensureProfile(supabase, user);
    setProfile(row);
    if (row) {
      const { data: part } = await supabase
        .from("event_participations")
        .select("work_summary, project_title, project_link")
        .eq("event_id", eventId)
        .eq("user_id", row.id)
        .maybeSingle();
      setParticipation((part as Participation | null) ?? null);
    }
    setChecked(true);
  }, [eventId]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time session/profile load on mount (same pattern as useMyProfile)
    load();
  }, [load]);

  if (!checked) return null;

  // Logged out: registration needs an account (MEMBER/BASHER/CAPTAIN).
  if (!profile) {
    return (
      <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-line pt-4">
        <Link href="/login" className="btn btn-primary !py-2 text-sm">Login to register</Link>
        <span className="text-sm text-muted">Partner-clan Members and Bashers can sign up for this event.</span>
      </div>
    );
  }

  // GUEST: personal workspace only — no event registration (Captain upgrades).
  if (!canRegisterForEvents(profile.role)) {
    return (
      <div className="mt-5 border-t border-line pt-4">
        <p className="text-sm leading-6 text-muted">
          You&apos;re logged in as a <span className="font-semibold text-white">Guest</span>, so event registration
          isn&apos;t open yet. <Link href="/join" className="font-semibold text-accent hover:underline">Apply to join the clan</Link> or
          ask the Captain to upgrade your account to <span className="text-white">Member</span> (partner clan) or <span className="text-white">Basher</span>.
        </p>
      </div>
    );
  }

  async function register() {
    const supabase = getSupabaseBrowserClient();
    if (!supabase || !profile || pending) return;
    setPending(true);
    setState({ ok: false, message: "" });
    const { error } = await supabase
      .from("event_participations")
      .insert({ event_id: eventId, user_id: profile.id });
    setPending(false);
    if (error) {
      setState({
        ok: false,
        message: `Could not register: ${error.message} (if this persists, apply Supabase migrations 13_add_basher_guest_role_values.sql + 14_four_roles_basher_member_guest.sql)`,
      });
      return;
    }
    setParticipation({ work_summary: "", project_title: "", project_link: "" });
    setEditing(true);
    setState({ ok: true, message: "You're registered for this event. Add your project/work below when it's ready." });
    router.refresh();
  }

  async function unregister() {
    const supabase = getSupabaseBrowserClient();
    if (!supabase || !profile || pending) return;
    setPending(true);
    setState({ ok: false, message: "" });
    const { error } = await supabase
      .from("event_participations")
      .delete()
      .eq("event_id", eventId)
      .eq("user_id", profile.id);
    setPending(false);
    if (error) {
      setState({ ok: false, message: `Could not unregister: ${error.message}` });
      return;
    }
    setParticipation(null);
    setEditing(false);
    setState({ ok: true, message: "Registration removed." });
    router.refresh();
  }

  async function saveSubmission(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const supabase = getSupabaseBrowserClient();
    if (!supabase || !profile || pending) return;
    setPending(true);
    setState({ ok: false, message: "" });
    const fd = new FormData(e.currentTarget);
    const payload = {
      event_id: eventId,
      user_id: profile.id,
      project_title: String(fd.get("projectTitle") || "").trim(),
      work_summary: String(fd.get("workSummary") || "").trim(),
      project_link: String(fd.get("projectLink") || "").trim(),
    };
    const { error } = await supabase
      .from("event_participations")
      .upsert(payload, { onConflict: "event_id,user_id" });
    setPending(false);
    if (error) {
      setState({ ok: false, message: `Could not save: ${error.message}` });
      return;
    }
    setParticipation(payload);
    setEditing(false);
    setState({ ok: true, message: "Your event work was saved." });
    router.refresh();
  }

  const fid = (suffix: string) => `${eventId}-${suffix}`;

  return (
    <div className="mt-5 border-t border-line pt-4">
      <FormMessage state={state} />
      {!participation ? (
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" onClick={register} disabled={pending} className="btn btn-primary !py-2 text-sm">
            {pending ? "Registering..." : "Register for this event"}
          </button>
          <span className="text-sm text-muted">Logged in as {profile.display_name} (@{profile.handle})</span>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-3">
            <span className="badge badge-accent">Registered ✓</span>
            {!editing && (
              <>
                <button type="button" onClick={() => setEditing(true)} className="btn btn-secondary !py-1.5 text-xs">Edit my work</button>
                <button type="button" onClick={unregister} disabled={pending} className="btn btn-danger !py-1.5 text-xs">
                  {pending ? "Removing..." : "Unregister"}
                </button>
              </>
            )}
          </div>
          {editing ? (
            <form onSubmit={saveSubmission} className="space-y-3">
              <div>
                <label htmlFor={fid("title")} className="label">Project / work title</label>
                <input id={fid("title")} name="projectTitle" className="input" defaultValue={participation.project_title} placeholder="What you worked on" />
              </div>
              <div>
                <label htmlFor={fid("work")} className="label">Work summary</label>
                <textarea id={fid("work")} name="workSummary" rows={3} className="input resize-y" defaultValue={participation.work_summary} placeholder="What you completed for this event" />
              </div>
              <div>
                <label htmlFor={fid("link")} className="label">Project link (optional)</label>
                <input id={fid("link")} name="projectLink" className="input" defaultValue={participation.project_link} placeholder="https://..." />
              </div>
              <div className="flex gap-2">
                <button type="submit" disabled={pending} className="btn btn-primary !py-2 text-sm">{pending ? "Saving..." : "Save my work"}</button>
                <button type="button" onClick={() => setEditing(false)} className="btn btn-ghost text-sm">Cancel</button>
              </div>
            </form>
          ) : participation.project_title || participation.work_summary ? (
            <p className="text-sm text-muted">
              {participation.project_title && <><span className="text-white">{participation.project_title}</span> · </>}
              registration saved — use Edit my work to update it.
            </p>
          ) : (
            <p className="text-sm text-muted">Registered — add your project/work with Edit my work once it&apos;s ready.</p>
          )}
        </div>
      )}
    </div>
  );
}
