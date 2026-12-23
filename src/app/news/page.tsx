import type { Metadata } from "next";
import Link from "next/link";
import { NEWS_POSTS } from "@/lib/site-data";
import { formatDate } from "@/components/ui";

export const metadata: Metadata = { title: "News" };

export default function NewsPage() {
  return (
    <main className="container-shell py-12 sm:py-16">
      <div className="max-w-3xl">
        <p className="section-kicker">AURA7F Clan</p>
        <h1 className="font-display text-4xl font-bold text-white sm:text-5xl">Clan News</h1>
        <p className="mt-4 text-lg leading-8 text-[#cbd5e1]">Announcements and updates from the clan.</p>
      </div>

      <div className="mt-10 grid gap-4 md:grid-cols-3">
        {NEWS_POSTS.map((post) => (
          <Link key={post.slug} href={`/news/${post.slug}`} className="panel panel-hover p-6 block">
            <p className="text-xs font-bold uppercase tracking-wide text-accent">{formatDate(post.date)}</p>
            <h2 className="mt-3 font-display text-2xl font-bold text-white">{post.title}</h2>
            <p className="mt-3 text-sm leading-7 text-muted">{post.excerpt}</p>
            <p className="mt-4 text-sm font-semibold text-accent">Read more →</p>
          </Link>
        ))}
      </div>
    </main>
  );
}
