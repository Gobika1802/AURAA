import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { NEWS_POSTS } from "@/lib/site-data";
import { BackLink, formatDate } from "@/components/ui";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const post = NEWS_POSTS.find((p) => p.slug === slug);
  return { title: post ? post.title : "News" };
}

export default async function NewsArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = NEWS_POSTS.find((p) => p.slug === slug);
  if (!post) notFound();

  return (
    <main className="container-shell py-12 sm:py-16">
      <BackLink href="/news" label="All news" />
      <article className="mx-auto mt-8 max-w-3xl">
        <p className="text-xs font-bold uppercase tracking-wide text-accent">{formatDate(post.date)}</p>
        <h1 className="mt-3 font-display text-4xl font-bold text-white sm:text-5xl">{post.title}</h1>
        <div className="panel mt-8 p-6 sm:p-8">
          {post.content.split("\n\n").map((para) => (
            <p key={para.slice(0, 24)} className="mb-4 text-base leading-8 text-[#dbe4f0] last:mb-0">
              {para}
            </p>
          ))}
        </div>
      </article>
    </main>
  );
}
