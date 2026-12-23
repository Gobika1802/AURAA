"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { getSupabaseBrowserClient } from "@/lib/supabase-browser";

const navLinks = [
  { href: "/", label: "Home" },
  { href: "/events", label: "Clan Events" },
  { href: "/about", label: "About" },
];

export function Navbar({ captainEmail = "" }: { captainEmail?: string }) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [sessionEmail, setSessionEmail] = useState<string>("");

  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => {
      setSessionEmail(data.session?.user.email?.toLowerCase() || "");
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setSessionEmail(session?.user.email?.toLowerCase() || "");
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  const isCaptain = Boolean(captainEmail && sessionEmail && sessionEmail === captainEmail.toLowerCase());
  const isHomePage = pathname === "/";
  
  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(href + "/");
  };

  async function logout() {
    const supabase = getSupabaseBrowserClient();
    if (supabase) await supabase.auth.signOut();
    setSessionEmail("");
    setOpen(false);
    router.push("/");
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-50 border-b border-line/80 bg-[#0f1419]/88 backdrop-blur-xl">
      <div className="container-shell flex h-[72px] items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-3 group shrink-0" onClick={() => setOpen(false)}>
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent text-white font-display font-black text-lg leading-none shadow-[0_0_24px_rgba(124,58,237,0.25)]">
            A
          </div>
          <div className="leading-none">
            <div className="font-display text-[1.05rem] font-bold tracking-[0.14em] text-white">AURA7F</div>
            <div className="mt-1 text-[0.62rem] font-semibold tracking-[0.22em] text-muted uppercase">Clan Community</div>
          </div>
        </Link>

        <nav className="hidden items-center gap-1 lg:flex">
           {navLinks.map((link) => (
             <Link
                key={link.href}
                href={link.href}
                className={`px-2.5 py-2 text-sm font-semibold rounded-md whitespace-nowrap ${
                  isActive(link.href) ? "text-accent" : "text-[#cbd5e1] hover:text-white hover:bg-white/[0.04]"
                }`}
              >
                {link.label}
              </Link>
           ))}
        </nav>

        <div className="hidden items-center gap-2 lg:flex shrink-0">
          {isCaptain ? (
            <>
              <Link href={isHomePage ? "/dashboard" : "/admin"} className="btn btn-primary text-sm !py-2.5">{isHomePage ? "Dashboard" : "Admin"}</Link>
              <button type="button" onClick={logout} className="btn btn-secondary text-sm !py-2.5">Logout</button>
            </>
          ) : sessionEmail ? (
            <>
              <Link href="/dashboard" className="btn btn-primary text-sm !py-2.5">Dashboard</Link>
              <button type="button" onClick={logout} className="btn btn-secondary text-sm !py-2.5">Logout</button>
            </>
          ) : (
            <>
              <Link href="/sign-up" className="btn btn-ghost text-sm">Sign up</Link>
              <Link href="/login" className="btn btn-primary text-sm !py-2.5">Login</Link>
            </>
          )}
        </div>

        <button
          type="button"
          aria-label="Toggle menu"
          aria-expanded={open}
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-line text-white lg:hidden"
          onClick={() => setOpen((v) => !v)}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            {open ? <path d="M6 6l12 12M18 6 6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
          </svg>
        </button>
      </div>

      {open && (
        <div className="border-t border-line bg-[#0f1419] lg:hidden">
          <nav className="container-shell flex flex-col py-4">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                className={`rounded-lg px-3 py-3 text-sm font-semibold ${
                  isActive(link.href) ? "text-accent bg-accent/[0.06]" : "text-[#dbe4f0]"
                }`}
              >
                {link.label}
              </Link>
            ))}
            <div className="mt-3 border-t border-line pt-4">
              {isCaptain ? (
                <div className="flex flex-col gap-2">
                  <Link href={isHomePage ? "/dashboard" : "/admin"} onClick={() => setOpen(false)} className="btn btn-primary w-full">{isHomePage ? "Dashboard" : "Admin"}</Link>
                  <button type="button" onClick={logout} className="btn btn-secondary w-full">Logout</button>
                </div>
              ) : sessionEmail ? (
                <div className="flex flex-col gap-2">
                  <Link href="/dashboard" onClick={() => setOpen(false)} className="btn btn-primary w-full">Dashboard</Link>
                  <button type="button" onClick={logout} className="btn btn-secondary w-full">Logout</button>
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  <Link href="/sign-up" onClick={() => setOpen(false)} className="btn btn-secondary w-full">Sign up</Link>
                  <Link href="/login" onClick={() => setOpen(false)} className="btn btn-primary w-full">Login</Link>
                </div>
              )}
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
