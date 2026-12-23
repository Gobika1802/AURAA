import type { Metadata } from "next";
import { CLAN_RULES } from "@/lib/site-data";

export const metadata: Metadata = { title: "Rules" };

export default function RulesPage() {
  return (
    <main className="container-shell py-12 sm:py-16">
      <div className="max-w-3xl">
        <p className="section-kicker">AURA7F Clan</p>
        <h1 className="font-display text-4xl font-bold text-white sm:text-5xl">Clan Rules</h1>
        <p className="mt-4 text-lg leading-8 text-[#cbd5e1]">
          Simple rules that keep AURA7F fair, friendly, and fun for everyone.
        </p>
      </div>

      <div className="mt-10 grid gap-4 md:grid-cols-2">
        {CLAN_RULES.map((section) => (
          <section key={section.title} className="panel p-6">
            <h2 className="font-display text-2xl font-bold text-white">{section.title}</h2>
            <ul className="mt-4 space-y-3 text-sm leading-6 text-muted">
              {section.rules.map((rule) => (
                <li key={rule} className="flex items-start gap-3">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
                  <span>{rule}</span>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </main>
  );
}
