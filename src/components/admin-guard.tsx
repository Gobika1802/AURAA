"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { getSupabaseBrowserClient } from "@/lib/supabase-browser";

export function AdminGuard({ captainEmail, children }: { captainEmail: string; children: ReactNode }) {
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
      // Logged in but not Captain Basher: keep the normal login, just no admin access.
      if (captainEmail && email !== captainEmail.toLowerCase()) {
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
  }, [captainEmail, router]);

  if (!allowed) {
    return (
      <main className="container-shell py-20">
        <p className="text-center text-muted">{checked ? "Redirecting to login..." : "Checking captain session..."}</p>
      </main>
    );
  }

  return <>{children}</>;
}
