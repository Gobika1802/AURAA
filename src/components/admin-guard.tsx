"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { getSupabaseBrowserClient } from "@/lib/supabase-browser";
import { isCaptainByEmail } from "@/lib/dashboard-data";

// Captain-only gate for /admin/*. "Captain" comes from the DB alone:
// the signed-in user's public.users row must have role = "CAPTAIN".
// No env/config is involved.
export function AdminGuard({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [allowed, setAllowed] = useState(false);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      router.replace("/login");
      return;
    }

    let cancelled = false;
    (async () => {
      const { data } = await supabase.auth.getSession();
      const email = data.session?.user.email?.toLowerCase() || "";
      if (cancelled) return;
      if (!email) {
        router.replace("/login");
        return;
      }
      // Logged in but not a captain (users.role !== "CAPTAIN" in DB):
      // keep the normal login, just no admin access.
      if (!(await isCaptainByEmail(supabase, email))) {
        if (cancelled) return;
        router.replace("/dashboard");
        return;
      }
      setAllowed(true);
      setChecked(true);
    })();

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session) router.replace("/login");
    });

    return () => {
      cancelled = true;
      listener.subscription.unsubscribe();
    };
  }, [router]);

  if (!allowed) {
    return (
      <main className="container-shell py-20">
        <p className="text-center text-muted">{checked ? "Redirecting to login..." : "Checking captain session..."}</p>
      </main>
    );
  }

  return <>{children}</>;
}
