import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getSupabaseClient } from "@/lib/supabase";
import { STATIC_MEMBERS } from "@/lib/site-data";
import { BackLink } from "@/components/ui";
import { ROLE_LABELS, isClanRosterRole, type UserRole } from "@/lib/dashboard-data";

export async function generateMetadata({ params }: { params: Promise<{ handle: string }> }): Promise<Metadata> {
  const { handle } = await params;
  const member = STATIC_MEMBERS.find((m) => m.handle === handle);
  return { title: member ? member.displayName : "Member" };
}

export default async function MemberProfilePage({ params }: { params: Promise<{ handle: string }> }) {
  const { handle } = await params;

  const supabase = getSupabaseClient();
  let dbMember: { display_name: string; handle: string; role: string | null } | null = null;
  if (supabase) {
    const { data } = await supabase
      .from("users")
      .select("display_name, handle, role")
      .eq("handle", handle)
      .maybeSingle();
    dbMember = data;
  }

  // Only the core-clan roster (CAPTAIN/BASHER) has a public member page.
  // MEMBER (partner clan) and GUEST accounts 404 here by design (migration 14).
  if (dbMember && !isClanRosterRole(dbMember.role)) notFound();

  const staticMember = STATIC_MEMBERS.find((m) => m.handle === handle);
  if (!dbMember && !staticMember) notFound();

  const displayName = dbMember?.display_name ?? staticMember?.displayName ?? handle;
  const role: UserRole = ((dbMember ? dbMember.role : staticMember?.role) ?? "BASHER") as UserRole;
  const isCaptain = role === "CAPTAIN";

  return (
    <main className="container-shell py-12 sm:py-16">
      <BackLink href="/members" label="All members" />
      <div className="mx-auto mt-8 max-w-2xl">
        <div className="panel p-8">
          <div className="flex items-center gap-5">
            <div className="flex h-20 w-20 items-center justify-center rounded-full bg-accent/15 text-accent font-display text-3xl font-bold uppercase">
              {displayName.charAt(0)}
            </div>
            <div>
              <h1 className="font-display text-3xl font-bold text-white">{displayName}</h1>
              <p className="text-muted">@{handle}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <span className={`badge ${isCaptain ? "badge-accent" : "badge-muted"}`}>
                  {ROLE_LABELS[role] ?? role}
                </span>
                <span className="badge badge-muted">{isCaptain ? "Clan Captain" : "Basher"}</span>
                {staticMember?.favoriteGame && <span className="badge badge-muted">{staticMember.favoriteGame}</span>}
              </div>
            </div>
          </div>
          {staticMember?.bio && <p className="mt-6 leading-8 text-[#dbe4f0]">{staticMember.bio}</p>}
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href={`/events`} className="btn btn-primary">Clan events</Link>
            <Link href="/join" className="btn btn-secondary">Join the clan</Link>
          </div>
        </div>
      </div>
    </main>
  );
}
