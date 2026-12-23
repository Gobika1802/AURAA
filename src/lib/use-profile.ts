"use client";

import { useCallback, useEffect, useState } from "react";
import { getSupabaseBrowserClient } from "@/lib/supabase-browser";
import { ensureProfile, fetchProfileByEmail, type Profile } from "@/lib/dashboard-data";
import type { SupabaseClient } from "@supabase/supabase-js";

export type MyProfileState = {
  supabase: SupabaseClient | null;
  email: string;
  profile: Profile | null;
  setProfile: (p: Profile | null) => void;
  loading: boolean;
  reload: () => Promise<void>;
};

export function useMyProfile(captainEmail = ""): MyProfileState {
  const [supabase] = useState(() => getSupabaseBrowserClient());
  const [email, setEmail] = useState("");
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async () => {
    if (!supabase) return;
    const { data } = await supabase.auth.getSession();
    const user = data.session?.user;
    if (!user?.email) return;
    setEmail(user.email);
    const row = await ensureProfile(supabase, user, captainEmail);
    setProfile(row);
    setLoading(false);
  }, [supabase, captainEmail]);

  useEffect(() => {
    reload();
  }, [reload]);

  return { supabase, email, profile, setProfile, loading, reload };
}

export { fetchProfileByEmail };
