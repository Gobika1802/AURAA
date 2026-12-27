"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { getSupabaseBrowserClient } from "@/lib/supabase-browser";
import { ensureProfile, fetchProfileByEmail, hasDashboardAccess, type UserRole } from "@/lib/dashboard-data";

// Roles are decided by the DB alone: public.users.role (CAPTAIN / BASHER /
// MEMBER / GUEST, loaded with the profile below). No env/config is involved.
// MEMBER (partner clan) gets an events-focused sidebar; everyone else the
// personal-workspace dashboard. Admin links are Captain-only.

const PUBLIC_ITEMS = [
  { href: "/", label: "Home", icon: "M3 10.5 12 3l9 7.5V21h-6v-6H9v6H3z" },
  { href: "/events", label: "Clan Events", icon: "M8 2v3M16 2v3M3 9h18M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z" },
  { href: "/about", label: "About", icon: "M12 16v-5M12 8h.01M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z" },
];

const DASHBOARD_ITEMS = [
  { href: "/dashboard", label: "Overview", icon: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z" },
  { href: "/dashboard/profile", label: "Profile", icon: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 9a7 7 0 0 1 14 0" },
  { href: "/dashboard/projects", label: "Projects", icon: "M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" },
  { href: "/dashboard/tasks", label: "Tasks", icon: "M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01" },
  { href: "/dashboard/certificates", label: "Certificates", icon: "M7 3h8l4 4v14H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm8 1v4h4" },
  { href: "/dashboard/roadmap", label: "Roadmap", icon: "M13 3a9 9 0 1 0 9 9M13 3v9l6-6M13 12l-6 6" },
];

// MEMBER (partner clan): event registration only — no personal workspace.
const MEMBER_ITEMS = [
  DASHBOARD_ITEMS[0],
  DASHBOARD_ITEMS[1],
  { href: "/events", label: "Clan Events", icon: "M8 2v3M16 2v3M3 9h18M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z" },
];

const AUTH_PAGES = ["/login", "/sign-up", "/reset-password"];

export function AppChrome({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [checked, setChecked] = useState(false);
  const [email, setEmail] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [handle, setHandle] = useState("");
  const [role, setRole] = useState<UserRole | null>(null);
  const isCaptain = role === "CAPTAIN";
  const [mobileOpen, setMobileOpen] = useState(false);
  const isAuthPage = AUTH_PAGES.some((p) => pathname === p);
  const isDashboard = pathname.startsWith("/dashboard");
  const isAdmin = pathname.startsWith("/admin");
  const hideTopNav = isDashboard || isAdmin;

  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setChecked(true);
      return;
    }

    let cancelled = false;

    async function syncSession(nextEmail: string, user: { email?: string; user_metadata?: Record<string, unknown> } | null) {
      if (cancelled) return;
      setEmail(nextEmail);
      setChecked(true);
      if (!nextEmail) {
        setDisplayName("");
        setHandle("");
        setRole(null);
        return;
      }
      // Best effort: make sure the logged-in user has a public profile row.
      const row = user ? await ensureProfile(supabase!, user) : await fetchProfileByEmail(supabase!, nextEmail);
      if (cancelled) return;
      setDisplayName(row?.display_name || nextEmail.split("@")[0]);
      setHandle(row?.handle || "");
      setRole(row?.role ?? null);
    }

    supabase.auth.getSession().then(({ data }) => {
      const user = data.session?.user;
      syncSession(user?.email?.toLowerCase() || "", user || null);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      const user = session?.user;
      syncSession(user?.email?.toLowerCase() || "", user || null);
    });

    return () => {
      cancelled = true;
      listener.subscription.unsubscribe();
    };
  }, []);

  // Dashboard requires login.
  useEffect(() => {
    if (checked && isDashboard && !email) router.replace("/login");
  }, [checked, isDashboard, email, router]);

  async function logout() {
    const supabase = getSupabaseBrowserClient();
    if (supabase) await supabase.auth.signOut();
    setEmail("");
    setMobileOpen(false);
    router.push("/");
    router.refresh();
  }

  // While checking the session, render no chrome (avoids a top-nav flash after login).
  if (!checked) {
    return <div className="flex-1">{children}</div>;
  }

  // Logged out, on auth pages, or on the home page: classic top navbar + footer (no side nav on home).
  const isHome = pathname === "/";
  if (!email || isAuthPage || isHome) {
    return (
      <>
        <Navbar isCaptain={isCaptain} />
        <div className="flex-1">{children}</div>
        <Footer />
      </>
    );
  }

  // Logged in: top navbar AND side nav together — on every page.
  const navContent = (
    <>
      <div className="border-b border-line px-5 py-5">
        <Link href="/" className="flex items-center gap-3" onClick={() => setMobileOpen(false)}>
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent font-display text-lg font-black text-white">A</div>
          <div className="leading-none">
            <div className="font-display text-[1.05rem] font-bold tracking-[0.14em] text-white">AURA7F</div>
            <div className="mt-1 text-[0.6rem] font-semibold uppercase tracking-[0.2em] text-muted">Clan Community</div>
          </div>
        </Link>
      </div>

      

      <nav className="flex-1 px-3 py-4">
        {!isAdmin && !isDashboard && (
          <>
        <p className="px-3 pb-2 text-[0.68rem] font-bold uppercase tracking-[0.16em] text-muted">Explore</p>
        <div className="flex flex-col gap-1">
          {PUBLIC_ITEMS.map((item) => {
            const active = item.href === "/" ? pathname === "/" : pathname === item.href || pathname.startsWith(item.href + "/");
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold transition-colors ${
                  active
                    ? "border border-accent/20 bg-accent/10 text-accent"
                    : "border border-transparent text-[#cfd8e6] hover:bg-white/[0.04] hover:text-white"
                }`}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="shrink-0">
                  <path d={item.icon} strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
          </>
        )}

        <p className="px-3 pb-2 pt-5 text-[0.68rem] font-bold uppercase tracking-[0.16em] text-muted">My Dashboard</p>
        <div className="flex flex-col gap-1">
          {(role && !hasDashboardAccess(role) ? MEMBER_ITEMS : DASHBOARD_ITEMS).map((item) => {
            const active = item.href === "/dashboard" ? pathname === "/dashboard" : pathname === item.href || pathname.startsWith(item.href + "/");
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold transition-colors ${
                  active
                    ? "border border-accent/20 bg-accent/10 text-accent"
                    : "border border-transparent text-[#cfd8e6] hover:bg-white/[0.04] hover:text-white"
                }`}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="shrink-0">
                  <path d={item.icon} strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                <span>{item.label}</span>
              </Link>
            );
          })}
          {isCaptain && (
            <>
              <Link
                href="/admin"
                onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold transition-colors ${
                  pathname.startsWith("/admin")
                    ? "border border-accent/20 bg-accent/10 text-accent"
                    : "border border-transparent text-[#cfd8e6] hover:bg-white/[0.04] hover:text-white"
                }`}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="shrink-0">
                  <path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                <span>Admin (Captain)</span>
              </Link>
              <Link
                href="/admin/festivals"
                onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold transition-colors ${
                  pathname.startsWith("/admin/festivals")
                    ? "border border-accent/20 bg-accent/10 text-accent"
                    : "border border-transparent text-[#cfd8e6] hover:bg-white/[0.04] hover:text-white"
                }`}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="shrink-0">
                  <path d="M8 2v3M16 2v3M3 9h18M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                <span>Festivals (Captain)</span>
              </Link>
              <Link
                href="/admin/users"
                onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold transition-colors ${
                  pathname.startsWith("/admin/users")
                    ? "border border-accent/20 bg-accent/10 text-accent"
                    : "border border-transparent text-[#cfd8e6] hover:bg-white/[0.04] hover:text-white"
                }`}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="shrink-0">
                  <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm13 10v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                <span>Users &amp; Roles (Captain)</span>
              </Link>
            </>
          )}
        </div>
      </nav>

      <div className="mt-auto border-t border-line p-4">
        <button type="button" onClick={logout} className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold text-[#fda4af] hover:bg-[rgba(244,63,94,0.08)]">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="shrink-0">
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span>Logout</span>
        </button>
      </div>
    </>
  );

  return (
    <>
      {/* No top navbar inside the dashboard or admin — side nav only there. */}
      {!hideTopNav && <Navbar isCaptain={isCaptain} />}
      <div className="flex flex-1 w-full flex-col lg:flex-row">
      {/* Mobile: slim bar with menu button that opens the side nav (sticks under the top navbar when present) */}
      <div className={`sticky ${hideTopNav ? "top-0" : "top-[72px]"} z-30 flex items-center justify-between border-b border-line bg-[#0f1419]/95 px-4 py-3 backdrop-blur lg:hidden`}>
        <Link href="/" className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent font-display text-base font-black text-white">A</div>
          <span className="font-display font-bold tracking-[0.12em] text-white">AURA7F</span>
        </Link>
        <button
          type="button"
          aria-label="Toggle menu"
          aria-expanded={mobileOpen}
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-line text-white"
          onClick={() => setMobileOpen((v) => !v)}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            {mobileOpen ? <path d="M6 6l12 12M18 6 6 18" /> : <path d="M3 6h18M3 12h18M3 18h18" />}
          </svg>
        </button>
      </div>

      {mobileOpen && (
        <div className="border-b border-line bg-[#1a2332] lg:hidden">
          <div className="flex flex-col">{navContent}</div>
        </div>
      )}

      {/* Side nav (desktop) */}
      <aside className={`hidden lg:sticky ${hideTopNav ? "lg:top-0 lg:h-screen" : "lg:top-[72px] lg:h-[calc(100vh-72px)]"} lg:flex lg:w-[280px] lg:shrink-0 lg:flex-col lg:self-start lg:border-r lg:border-line lg:bg-[#161d2a]`}>
        {navContent}
      </aside>

      <div className="min-w-0 flex-1">
        {isDashboard ? (
           <div className="mx-auto w-full max-w-[1200px] px-4 py-6 sm:px-6 lg:px-10 lg:py-8">
             {children}

             <div className="mt-6 flex justify-end">
                  <div className="text-right">
                     <p className="text-sm font-semibold text-white">
                         {displayName || email}
                     </p>
                     <p className="text-xs text-muted">{email}</p>
                  </div>
              </div>
           </div>
        ) : children}
      </div>
      </div>
      <Footer />
    </>
  );
}
