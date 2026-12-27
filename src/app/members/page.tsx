import type { Metadata } from "next";
import Link from "next/link";
import { getSupabaseClient } from "@/lib/supabase";
import { STATIC_MEMBERS } from "@/lib/site-data";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Members" };

type DbMember = { display_name: string; handle: string; role: string | null };

export default async function MembersPage() {
  const supabase = getSupabaseClient();
  let dbMembers: DbMember[] = [];

  // Roster = core clan only (migrations 13+14 roles): CAPTAIN + BASHER.
  // MEMBER (partner clan) and GUEST accounts exist but are not listed here.
  if (supabase) {
    const { data, error } = await supabase
      .from("users")
      .select("display_name, handle, role")
      .in("role", ["CAPTAIN", "BASHER"])
      .order("display_name", { ascending: true });
    if (!error && data) dbMembers = data as DbMember[];
  }

  // Before-database-connect roster is the fallback; DB members win when present.
  const members =
    dbMembers.length > 0
      ? dbMembers.map((m) => {
          const role = m.role ?? "BASHER";
          return {
            handle: m.handle,
            displayName: m.display_name,
            role,
            title: role === "CAPTAIN" ? "Clan Captain" : "Basher",
            favoriteGame: "",
            bio: "",
          };
        })
      : STATIC_MEMBERS;

  return (
    <main className="container-shell py-12 sm:py-16">
      <div className="max-w-3xl">
        <p className="section-kicker">AURA7F Clan</p>
        <h1 className="font-display text-4xl font-bold text-white sm:text-5xl">Members</h1>
        <p className="mt-4 text-lg leading-8 text-[#cbd5e1]">
          The Captain and Bashers behind AURA7F. Partner-clan Members join our events but aren&apos;t part of this roster.
        </p>
      </div>

      <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {members.map((member) => (
          <Link key={member.handle} href={`/members/${member.handle}`} className="panel panel-hover p-6 block">
            <div className="flex items-center gap-4">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-accent/15 text-accent font-display text-xl font-bold uppercase">
                {member.displayName.charAt(0)}
              </div>
              <div className="min-w-0">
                <p className="font-display text-lg font-bold text-white truncate">{member.displayName}</p>
                <p className="text-sm text-muted">@{member.handle}</p>
              </div>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <span className={`badge ${member.role === "CAPTAIN" ? "badge-accent" : "badge-muted"}`}>{member.role}</span>
              <span className="badge badge-muted">{member.title}</span>
              {member.favoriteGame && <span className="badge badge-muted">{member.favoriteGame}</span>}
            </div>
            {member.bio && <p className="mt-4 text-sm leading-6 text-muted">{member.bio}</p>}
          </Link>
        ))}
      </div>
    </main>
  );
}
