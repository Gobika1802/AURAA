import Link from "next/link";

export function Footer() {
  return (
    <footer className="border-t border-line bg-[#0c1117]">
      <div className="container-shell py-10">
        <div className="grid gap-8 md:grid-cols-[1.2fr_0.8fr_0.8fr]">
          <div>
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent text-white font-display font-black text-lg">A</div>
              <div>
                <p className="font-display text-lg font-bold tracking-[0.12em] text-white">AURA7F</p>
                <p className="text-[0.65rem] font-semibold tracking-[0.2em] text-muted uppercase">Clan Community</p>
              </div>
            </div>
            <p className="mt-4 max-w-md text-sm leading-7 text-muted">
              A clan space for news, events, members, and achievements. Seven Forces. One Aura.
            </p>
          </div>
          <div>
            <p className="text-sm font-bold text-white">Explore</p>
            <ul className="mt-4 space-y-2 text-sm text-muted">
              <li><Link href="/" className="hover:text-accent">Home</Link></li>
              <li><Link href="/news" className="hover:text-accent">News</Link></li>
              <li><Link href="/events" className="hover:text-accent">Clan Events</Link></li>
              <li><Link href="/members" className="hover:text-accent">Members</Link></li>
              <li><Link href="/about" className="hover:text-accent">About</Link></li>
            </ul>
          </div>
          <div>
            <p className="text-sm font-bold text-white">Community</p>
            <ul className="mt-4 space-y-2 text-sm text-muted">
              <li><Link href="/rules" className="hover:text-accent">Rules</Link></li>
              <li><Link href="/join" className="hover:text-accent">Join the clan</Link></li>
              <li><Link href="/contact" className="hover:text-accent">Contact</Link></li>
              <li><Link href="/login" className="hover:text-accent">Captain login</Link></li>
            </ul>
          </div>
        </div>
        <div className="mt-10 flex flex-col gap-3 border-t border-line pt-6 text-xs text-muted sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} AURA7F Clan. All rights reserved.</p>
          <p>Seven Forces. One Aura.</p>
        </div>
      </div>
    </footer>
  );
}
