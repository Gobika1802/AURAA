import Link from "next/link";
import { getSupabaseClient } from "@/lib/supabase";
import { NEWS_POSTS, STATIC_EVENTS } from "@/lib/site-data";
import { formatDate } from "@/components/ui";

export const dynamic = "force-dynamic";

type EventPreview = { id: string; title: string; event_date: string | null; location: string | null };

async function getUpcomingEvents(): Promise<EventPreview[]> {
  const supabase = getSupabaseClient();
  if (supabase) {
    const { data, error } = await supabase
      .from("clan_events")
      .select("id, title, event_date, location")
      .order("event_date", { ascending: true, nullsFirst: false })
      .limit(3);
    if (!error && data && data.length > 0) return data as EventPreview[];
  }
  return STATIC_EVENTS.slice(0, 3).map((e) => ({ id: e.id, title: e.title, event_date: e.event_date, location: e.location }));
}

export default async function HomePage() {
  const events = await getUpcomingEvents();
  const news = NEWS_POSTS.slice(0, 3);

  return (
    <main>
      <section className="container-shell py-20 sm:py-28">
        <div className="max-w-3xl">
          <p className="section-kicker">AURA7F Clan</p>
          <h1 className="font-display text-4xl font-bold leading-tight text-white sm:text-6xl">
            Seven Forces.
            <span className="block text-accent">One Aura.</span>
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-8 text-[#cbd5e1]">
            A community hub for AURA7F members. Follow clan news, events, members, and achievements — all in one place.
            No login needed to explore.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/join" className="btn btn-primary">Join the clan</Link>
            <Link href="/events" className="btn btn-secondary">View clan events</Link>
            <Link href="/news" className="btn btn-ghost">Latest news</Link>
          </div>
        </div>

        <div id="about" className="mt-16 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { title: "Clan events", desc: "See what the clan is working on and upcoming community activities." },
            { title: "News", desc: "Announcements and updates posted by the captain for the whole clan." },
            { title: "Members", desc: "Meet the members behind AURA7F and their roles in the clan." },
            { title: "Achievements", desc: "Member projects, milestones, and work completed together." },
          ].map((item) => (
            <div key={item.title} className="panel p-6">
              <div className="mb-4 h-2 w-10 rounded-full bg-accent" />
              <h2 className="font-display text-xl font-bold text-white">{item.title}</h2>
              <p className="mt-3 text-sm leading-7 text-muted">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="border-t border-line bg-[#161d2a]">
        <div className="container-shell py-16">
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="panel p-6">
              <div className="flex items-center justify-between gap-4">
                <h2 className="font-display text-2xl font-bold text-white">Upcoming events</h2>
                <Link href="/events" className="text-sm font-semibold text-accent hover:underline">View all</Link>
              </div>
              <div className="mt-5 space-y-3">
                {events.map((event) => (
                  <div key={event.id} className="rounded-xl border border-line bg-[#141c28] p-4">
                    <p className="font-semibold text-white">{event.title}</p>
                    <p className="mt-1 text-sm text-muted">
                      {formatDate(event.event_date)}{event.location ? ` · ${event.location}` : ""}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="panel p-6">
              <div className="flex items-center justify-between gap-4">
                <h2 className="font-display text-2xl font-bold text-white">Latest news</h2>
                <Link href="/news" className="text-sm font-semibold text-accent hover:underline">View all</Link>
              </div>
              <div className="mt-5 space-y-3">
                {news.map((post) => (
                  <Link key={post.slug} href={`/news/${post.slug}`} className="block rounded-xl border border-line bg-[#141c28] p-4">
                    <p className="text-xs font-bold uppercase tracking-wide text-accent">{formatDate(post.date)}</p>
                    <p className="mt-2 font-semibold text-white">{post.title}</p>
                    <p className="mt-1 text-sm leading-6 text-muted">{post.excerpt}</p>
                  </Link>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-10 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="font-display text-3xl font-bold text-white">One clan, one hub.</h2>
              <p className="mt-2 max-w-xl text-muted leading-7">
                Events are managed by Captain Basher and shared with the whole community. Want in? Apply to join.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link href="/join" className="btn btn-primary">Join AURA7F</Link>
              <Link href="/members" className="btn btn-secondary">Meet the members</Link>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
