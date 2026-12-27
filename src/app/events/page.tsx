import type { Metadata } from "next";
import { getSupabaseClient } from "@/lib/supabase";
import { STATIC_EVENTS } from "@/lib/site-data";
import { EventRegister } from "@/components/event-register";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Clan Events" };

type Participation = {
  id: string;
  work_summary: string;
  project_title: string;
  project_link: string;
  user: {
    display_name: string;
    handle: string;
  } | null;
};

type ClanEvent = {
  id: string;
  title: string;
  description: string | null;
  event_date: string | null;
  location: string | null;
  created_at: string;
  participations: Participation[] | null;
};

function formatDate(value: string | null): string {
  if (!value) return "—";
  const d = new Date(value);
  if (isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export default async function PublicClanEventsPage() {
  const supabase = getSupabaseClient();
  let events: ClanEvent[] = [];

  if (supabase) {
    const { data, error } = await supabase
      .from("clan_events")
      .select(
        `
        id,
        title,
        description,
        event_date,
        location,
        created_at,
        participations:event_participations (
          id,
          work_summary,
          project_title,
          project_link,
          user:users!event_participations_user_id_fkey (
            display_name,
            handle
          )
        )
        `,
      )
      .order("event_date", { ascending: false, nullsFirst: false })
      .order("created_at", { ascending: false });

    if (!error && data) {
      events = data as unknown as ClanEvent[];
    }
  }

  // Registration only works for real DB events (static fallback ids can't join).
  const dbBacked = events.length > 0;

  // Pre-database-connect fallback content, shown until the captain posts real events.
  if (events.length === 0) {
    events = STATIC_EVENTS.map((e) => ({
      id: e.id,
      title: e.title,
      description: e.description,
      event_date: e.event_date,
      location: e.location,
      created_at: e.event_date || "",
      participations: [],
    }));
  }

  return (
    <main className="container-shell py-12 sm:py-16">
      <div className="max-w-3xl">
        <p className="section-kicker">AURA7F Clan</p>
        <h1 className="font-display text-4xl font-bold text-white sm:text-5xl">Clan Events</h1>
        <p className="mt-4 text-lg leading-8 text-[#cbd5e1]">
          See what the clan is working on. Events and member participation are listed here.
          Bashers, partner-clan Members, and the Captain can register below; Guests can browse and apply to join.
        </p>
      </div>

      <div className="mt-10 space-y-6">
        {events.length === 0 ? (
          <div className="panel p-8 text-muted">No clan events have been posted yet.</div>
        ) : (
          events.map((event) => {
            const participations = event.participations ?? [];
            return (
              <div key={event.id} className="panel p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-display text-2xl font-bold text-white">{event.title}</p>
                    <p className="mt-2 text-sm text-muted">
                      {event.event_date ? formatDate(event.event_date) : "Date TBA"}
                      {event.location ? ` · ${event.location}` : ""}
                    </p>
                  </div>
                  <span className="badge badge-accent">
                    {participations.length} participant{participations.length === 1 ? "" : "s"}
                  </span>
                </div>

                {event.description && (
                  <p className="mt-4 text-sm leading-7 text-[#dbe4f0] whitespace-pre-wrap">{event.description}</p>
                )}

                <div className="mt-5 border-t border-line pt-4">
                  <p className="text-sm font-semibold text-white mb-3">Participation & work completed</p>
                  {participations.length === 0 ? (
                    <p className="text-sm text-muted">No participation records yet.</p>
                  ) : (
                    <div className="grid gap-3 md:grid-cols-2">
                      {participations.map((p) => (
                        <div key={p.id} className="rounded-xl border border-line bg-[#141c28] p-4">
                          {p.user && (
                            <p className="font-semibold text-white">
                              {p.user.display_name} <span className="text-muted font-normal">@{p.user.handle}</span>
                            </p>
                          )}
                          {p.project_title && (
                            <p className="mt-2 text-sm text-[#dbe4f0]">
                              <span className="text-muted">Project:</span> {p.project_title}
                            </p>
                          )}
                          {p.work_summary && (
                            <p className="mt-1 text-sm text-muted leading-6 whitespace-pre-wrap">{p.work_summary}</p>
                          )}
                          {p.project_link && (
                            <a
                              href={p.project_link}
                              target="_blank"
                              rel="noreferrer noopener"
                              className="mt-2 inline-block text-sm text-accent hover:underline"
                            >
                              Project link ↗
                            </a>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {dbBacked && <EventRegister eventId={event.id} />}
              </div>
            );
          })
        )}
      </div>
    </main>
  );
}
