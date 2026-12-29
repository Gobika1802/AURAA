"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { getSupabaseBrowserClient } from "@/lib/supabase-browser";
import { FormMessage, type ClientFormState } from "@/components/ui";

type Application = {
  id: string;
  display_name: string;
  email: string;
  discord_handle: string | null;
  favorite_games: string;
  experience: string;
  why_join: string;
  availability: string | null;
  status: string;
  created_at: string;
};

type ContactMessage = {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: string;
  created_at: string;
};

export default function AdminPage() {
  const [applications, setApplications] = useState<Application[]>([]);
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [eventCount, setEventCount] = useState(0);
  const [state, setState] = useState<ClientFormState>({ ok: false, message: "" });
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    setLoading(true);
    const [apps, msgs, events] = await Promise.all([
      supabase.from("applications").select("*").order("created_at", { ascending: false }),
      supabase.from("contact_messages").select("*").order("created_at", { ascending: false }),
      supabase.from("clan_events").select("id", { count: "exact", head: true }),
    ]);
    if (apps.data) setApplications(apps.data as Application[]);
    if (msgs.data) setMessages(msgs.data as ContactMessage[]);
    setEventCount(events.count ?? 0);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function setApplicationStatus(app: Application, status: string) {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    const { error } = await supabase.from("applications").update({ status }).eq("id", app.id);
    if (error) {
      setState({ ok: false, message: "Could not update application. Apply the Supabase migration for captain write access." });
      return;
    }
    // Approving a join application makes the applicant a core clan member:
    // if they already have an account, promote it to BASHER right away
    // (they keep Guest if they sign up later — promote then on /admin/users).
    if (status === "APPROVED") {
      const { data: promoted } = await supabase
        .from("users")
        .update({ role: "BASHER" })
        .eq("email", app.email.trim().toLowerCase())
        .select("id");
      const didPromote = Boolean(promoted && promoted.length > 0);
      setState({
        ok: true,
        message: didPromote
          ? `Application approved — ${app.display_name}'s account is now a Basher.`
          : `Application approved. No account with that email yet — when they sign up (Guest), promote them on Users & Roles.`,
      });
    } else {
      setState({ ok: true, message: `Application marked ${status.toLowerCase()}.` });
    }
    load();
  }

  async function setMessageStatus(id: string, status: string) {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    const { error } = await supabase.from("contact_messages").update({ status }).eq("id", id);
    setState(
      error
        ? { ok: false, message: "Could not update message. Apply the Supabase migration for captain write access." }
        : { ok: true, message: "Message updated." },
    );
    if (!error) load();
  }

  const pendingApps = applications.filter((a) => a.status === "PENDING").length;
  const newMessages = messages.filter((m) => m.status === "NEW").length;

  return (
    <main className="container-shell py-10 sm:py-14">
      <p className="section-kicker">Captain Basher</p>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl font-bold text-white">Admin</h1>
          <p className="mt-3 text-muted">Manage clan events, festivals, join applications, contact messages, and the BeeLert bot DB.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/users" className="btn btn-secondary">Users &amp; Roles</Link>
          <Link href="/admin/festivals" className="btn btn-secondary">Manage festivals</Link>
          <Link href="/admin/beelert" className="btn btn-secondary">BeeLert bot DB</Link>
          <Link href="/admin/events" className="btn btn-primary">Manage events</Link>
        </div>
      </div>

      <div className="mt-8">
        <FormMessage state={state} />
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        {[
          { label: "Clan events", value: eventCount },
          { label: "Pending applications", value: pendingApps },
          { label: "New messages", value: newMessages },
        ].map((card) => (
          <div key={card.label} className="panel p-6">
            <p className="text-sm text-muted">{card.label}</p>
            <p className="mt-2 font-display text-4xl font-bold text-white">{loading ? "—" : card.value}</p>
          </div>
        ))}
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <section className="panel p-6">
          <h2 className="font-display text-2xl font-bold text-white">Join applications</h2>
          <div className="mt-5 space-y-4">
            {applications.length === 0 ? (
              <p className="text-sm text-muted">No applications yet.</p>
            ) : (
              applications.map((app) => (
                <div key={app.id} className="rounded-xl border border-line bg-[#141c28] p-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <p className="font-semibold text-white">{app.display_name} <span className="text-sm font-normal text-muted">({app.email})</span></p>
                    <span className="badge badge-muted">{app.status}</span>
                  </div>
                  {app.discord_handle && <p className="mt-2 text-sm text-muted">Discord: {app.discord_handle}</p>}
                  <p className="mt-2 text-sm text-[#dbe4f0]"><span className="text-muted">Games/domains:</span> {app.favorite_games}</p>
                  <p className="mt-1 text-sm text-muted leading-6">{app.experience}</p>
                  <p className="mt-1 text-sm text-muted leading-6">{app.why_join}</p>
                  {app.availability && <p className="mt-1 text-sm text-muted">Availability: {app.availability}</p>}
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button type="button" className="btn btn-primary !py-1.5 text-xs" onClick={() => setApplicationStatus(app, "APPROVED")}>Approve → Basher</button>
                    <button type="button" className="btn btn-danger !py-1.5 text-xs" onClick={() => setApplicationStatus(app, "REJECTED")}>Reject</button>
                    <button type="button" className="btn btn-ghost !py-1.5 text-xs" onClick={() => setApplicationStatus(app, "PENDING")}>Pending</button>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        <section className="panel p-6">
          <h2 className="font-display text-2xl font-bold text-white">Contact messages</h2>
          <div className="mt-5 space-y-4">
            {messages.length === 0 ? (
              <p className="text-sm text-muted">No messages yet.</p>
            ) : (
              messages.map((msg) => (
                <div key={msg.id} className="rounded-xl border border-line bg-[#141c28] p-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <p className="font-semibold text-white">{msg.subject}</p>
                    <span className="badge badge-muted">{msg.status}</span>
                  </div>
                  <p className="mt-1 text-sm text-muted">{msg.name} ({msg.email})</p>
                  <p className="mt-2 text-sm leading-6 text-muted">{msg.message}</p>
                  <div className="mt-3 flex gap-2">
                    <button type="button" className="btn btn-secondary !py-1.5 text-xs" onClick={() => setMessageStatus(msg.id, "READ")}>Mark read</button>
                    <button type="button" className="btn btn-ghost !py-1.5 text-xs" onClick={() => setMessageStatus(msg.id, "NEW")}>Mark new</button>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
