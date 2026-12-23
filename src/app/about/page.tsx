import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "About" };

export default function AboutPage() {
  return (
    <main>
      <section className="container-shell py-16 sm:py-20">
        <div className="max-w-3xl">
          <p className="section-kicker">About AURA7F</p>
          <h1 className="font-display text-4xl font-bold text-white sm:text-5xl">Built for the clan.</h1>
          <p className="mt-6 text-lg leading-8 text-[#cbd5e1]">
            AURA7F is a clan community where members share their growth, work, and
            contributions. Follow clan events, projects, and learning roadmaps in one place.
          </p>
        </div>

        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[
            {
              title: "Clan events",
              desc: "Clan events and participation are shared with the whole community.",
            },
            {
              title: "Real contributions",
              desc: "Projects and work completed by members for clan events.",
            },
            {
              title: "Clan coordination",
              desc: "Events, roadmaps, and achievements tracked together as a clan.",
            },
          ].map((item) => (
            <div key={item.title} className="panel p-6">
              <div className="mb-4 h-2 w-10 rounded-full bg-accent" />
              <h2 className="font-display text-xl font-bold text-white">{item.title}</h2>
              <p className="mt-3 text-sm leading-7 text-muted">{item.desc}</p>
            </div>
          ))}
        </div>

        <div className="mt-12 panel p-6 sm:p-8">
          <h2 className="font-display text-2xl font-bold text-white">Explore the clan</h2>
          <ul className="mt-5 grid gap-3 sm:grid-cols-2 text-sm text-[#dbe4f0]">
            {[
              "Clan events and participation",
              "Member projects and links",
              "Learning roadmaps and domains",
              "Achievements and milestones",
            ].map((t) => (
              <li key={t} className="flex items-start gap-3">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
                <span>{t}</span>
              </li>
            ))}
          </ul>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/events" className="btn btn-primary">View clan events</Link>
            <Link href="/" className="btn btn-secondary">Back to home</Link>
          </div>
        </div>
      </section>
    </main>
  );
}
