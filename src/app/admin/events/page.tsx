"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { getSupabaseBrowserClient } from "@/lib/supabase-browser";
import { Field, TextareaField, FormMessage, formatDate, type ClientFormState } from "@/components/ui";

type ClanEvent = {
  id: string;
  title: string;
  description: string | null;
  event_date: string | null;
  location: string | null;
};

export default function AdminEventsPage() {
  const [events, setEvents] = useState<ClanEvent[]>([]);
  const [state, setState] = useState<ClientFormState>({ ok: false, message: "" });
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<ClanEvent | null>(null);

  const load = useCallback(async () => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    setLoading(true);
    const { data } = await supabase
      .from("clan_events")
      .select("id, title, description, event_date, location")
      .order("event_date", { ascending: false, nullsFirst: false });
    if (data) setEvents(data as ClanEvent[]);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function captainUserId(): Promise<string | null> {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return null;
    const { data: sessionData } = await supabase.auth.getSession();
    const email = sessionData.session?.user.email;
    if (!email) return null;
    const { data } = await supabase.from("users").select("id").eq("email", email).maybeSingle();
    return (data as { id: string } | null)?.id ?? null;
  }

  async function createEvent(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    const fd = new FormData(e.currentTarget);
    const createdById = await captainUserId();
    if (!createdById) {
      setState({ ok: false, message: "Captain user row not found in public.users for this email. Add it (see README) then retry." });
      return;
    }
    const dateValue = String(fd.get("eventDate") || "").trim();
    const { error } = await supabase.from("clan_events").insert({
      title: String(fd.get("title") || "").trim(),
      description: String(fd.get("description") || "").trim(),
      event_date: dateValue ? new Date(dateValue).toISOString() : null,
      location: String(fd.get("location") || "").trim(),
      created_by_id: createdById,
    });
    setState(
      error
        ? { ok: false, message: `Could not create event: ${error.message}` }
        : { ok: true, message: "Event created." },
    );
    if (!error) {
      e.currentTarget.reset();
      load();
    }
  }

  async function saveEdit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!editing) return;
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    const fd = new FormData(e.currentTarget);
    const dateValue = String(fd.get("eventDate") || "").trim();
    const { error } = await supabase
      .from("clan_events")
      .update({
        title: String(fd.get("title") || "").trim(),
        description: String(fd.get("description") || "").trim(),
        event_date: dateValue ? new Date(dateValue).toISOString() : null,
        location: String(fd.get("location") || "").trim(),
      })
      .eq("id", editing.id);
    setState(error ? { ok: false, message: `Could not update event: ${error.message}` } : { ok: true, message: "Event updated." });
    if (!error) {
      setEditing(null);
      load();
    }
  }

  async function deleteEvent(id: string) {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    const { error } = await supabase.from("clan_events").delete().eq("id", id);
    setState(error ? { ok: false, message: `Could not delete event: ${error.message}` } : { ok: true, message: "Event deleted." });
    if (!error) load();
  }

  async function addParticipation(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    const fd = new FormData(e.currentTarget);
    const eventId = String(fd.get("eventId") || "");
    const handleValue = String(fd.get("memberHandle") || "").trim().replace(/^@/, "");
    const { data: member } = await supabase.from("users").select("id").eq("handle", handleValue).maybeSingle();
    if (!member) {
      setState({ ok: false, message: "Member not found. Use an existing member handle from the Members page." });
      return;
    }
    const { error } = await supabase.from("event_participations").upsert(
      {
        event_id: eventId,
        user_id: (member as { id: string }).id,
        work_summary: String(fd.get("workSummary") || "").trim(),
        project_title: String(fd.get("projectTitle") || "").trim(),
        project_link: String(fd.get("projectLink") || "").trim(),
      },
      { onConflict: "event_id,user_id" },
    );
    setState(error ? { ok: false, message: `Could not save participation: ${error.message}` } : { ok: true, message: "Participation saved." });
    if (!error) e.currentTarget.reset();
  }

  return (
    <main className="container-shell py-10 sm:py-14">
      <p className="section-kicker">Captain Basher</p>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl font-bold text-white">Manage Clan Events</h1>
          <p className="mt-3 text-muted">Only Captain Basher can create, edit, or delete events.</p>
        </div>
        <Link href="/admin" className="btn btn-secondary">Admin overview</Link>
      </div>

      <div className="mt-8">
        <FormMessage state={state} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className="panel p-6">
          <h2 className="font-display text-2xl font-bold text-white">Create event</h2>
          <form onSubmit={createEvent} className="mt-5 space-y-4">
            <Field label="Title" name="title" required placeholder="Event title" />
            <TextareaField label="Description" name="description" rows={3} placeholder="What is this event about?" />
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Event date" name="eventDate" type="date" />
              <Field label="Location" name="location" placeholder="Online / venue" />
            </div>
            <button type="submit" className="btn btn-primary">Create event</button>
          </form>

          <h2 className="mt-10 font-display text-2xl font-bold text-white">Add participation</h2>
          <p className="mt-2 text-sm text-muted">Record work a member completed for an event.</p>
          <form onSubmit={addParticipation} className="mt-4 space-y-4">
            <div>
              <label className="label" htmlFor="eventId">Event</label>
              <select id="eventId" name="eventId" required className="input" defaultValue="">
                <option value="" disabled>Select an event</option>
                {events.map((ev) => <option key={ev.id} value={ev.id}>{ev.title}</option>)}
              </select>
            </div>
            <Field label="Member handle" name="memberHandle" required placeholder="e.g. basher" hint="Without @." />
            <Field label="Project / work title" name="projectTitle" placeholder="What they worked on" />
            <TextareaField label="Work summary" name="workSummary" rows={3} placeholder="What the member completed" />
            <Field label="Project link (optional)" name="projectLink" placeholder="https://..." />
            <button type="submit" className="btn btn-primary">Save participation</button>
          </form>
        </section>

        <section className="panel p-6">
          <h2 className="font-display text-2xl font-bold text-white">Events</h2>
          <div className="mt-5 space-y-4">
            {loading ? (
              <p className="text-sm text-muted">Loading events...</p>
            ) : events.length === 0 ? (
              <p className="text-sm text-muted">No events in the database yet. Create the first one.</p>
            ) : (
              events.map((ev) => (
                <div key={ev.id} className="rounded-xl border border-line bg-[#141c28] p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold text-white">{ev.title}</p>
                      <p className="mt-1 text-xs text-muted">{formatDate(ev.event_date)}{ev.location ? ` · ${ev.location}` : ""}</p>
                    </div>
                    <div className="flex gap-2">
                      <button type="button" className="btn btn-ghost !py-1.5 text-xs" onClick={() => setEditing(editing?.id === ev.id ? null : ev)}>Edit</button>
                      <button type="button" className="btn btn-danger !py-1.5 text-xs" onClick={() => deleteEvent(ev.id)}>Delete</button>
                    </div>
                  </div>
                  {ev.description && <p className="mt-2 text-sm leading-6 text-muted">{ev.description}</p>}
                  {editing?.id === ev.id && (
                    <form onSubmit={saveEdit} className="mt-4 space-y-4 border-t border-line pt-4">
                      <Field label="Title" name="title" required defaultValue={ev.title} />
                      <TextareaField label="Description" name="description" rows={3} defaultValue={ev.description || ""} />
                      <div className="grid gap-4 sm:grid-cols-2">
                        <Field label="Event date" name="eventDate" type="date" defaultValue={ev.event_date ? ev.event_date.slice(0, 10) : ""} />
                        <Field label="Location" name="location" defaultValue={ev.location || ""} />
                      </div>
                      <div className="flex gap-2">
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
      </div>
    </main>
  );
}
