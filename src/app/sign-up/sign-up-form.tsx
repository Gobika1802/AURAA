"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getSupabaseBrowserClient } from "@/lib/supabase-browser";
import { Field, FormMessage, type ClientFormState } from "@/components/ui";

function makeHandleBase(name: string) {
  const base = name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9_]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 18);
  return base || "member";
}

export function SignUpForm() {
  const router = useRouter();
  const [state, setState] = useState<ClientFormState>({ ok: false, message: "" });
  const [pending, setPending] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPending(true);
    setState({ ok: false, message: "" });

    const fd = new FormData(e.currentTarget);
    const displayName = String(fd.get("displayName") || "").trim();
    const email = String(fd.get("email") || "").trim().toLowerCase();
    const password = String(fd.get("password") || "");

    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setPending(false);
      setState({ ok: false, message: "Sign up is not connected yet. Check Supabase env settings." });
      return;
    }

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { display_name: displayName } },
    });

    if (error) {
      setPending(false);
      setState({ ok: false, message: error.message });
      return;
    }

    // Create the public users row. New accounts are always GUEST (private
    // personal workspace) — MEMBER/BASHER/CAPTAIN are granted afterwards by
    // the Captain in the DB / /admin/users, never chosen at sign-up.
    // If email confirmation is required, there is no session yet — the row is created on first login path below.
    if (data.session && data.user) {
      const base = makeHandleBase(displayName);
      for (let attempt = 0; attempt < 4; attempt++) {
        const handle = attempt === 0 ? base : `${base}_${Math.floor(1000 + Math.random() * 9000)}`;
        const { error: insertError } = await supabase.from("users").insert({
          email,
          display_name: displayName,
          handle,
          role: "GUEST",
          password_hash: "supabase-auth",
        });
        if (!insertError) break;
        // Duplicate email/handle: try another handle; if email duplicate, account exists already.
        if (insertError.message.toLowerCase().includes("email")) break;
      }
    }

    setPending(false);
    if (!data.session) {
      setState({
        ok: true,
        message: "Account created! Check your email to confirm, then login.",
      });
      return;
    }

    router.push("/dashboard");
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="panel p-6 sm:p-8 space-y-5">
      <FormMessage state={state} />
      <Field label="Display name" name="displayName" required placeholder="Your name" />
      <Field label="Email" name="email" type="email" required placeholder="you@example.com" />
      <Field label="Password" name="password" type="password" required placeholder="At least 6 characters" />
      <button type="submit" disabled={pending} className="btn btn-primary w-full">
        {pending ? "Creating account..." : "Create account"}
      </button>
      <p className="text-center text-sm leading-6 text-muted">
        New accounts start as <span className="font-semibold text-white">Guest</span> — your own private workspace.
        The Captain can upgrade you to Member (partner clan, events) or Basher (core clan) later.
      </p>
      <p className="text-center text-sm text-muted">
        Already have an account?{" "}
        <Link href="/login" className="text-accent hover:underline">Login</Link>
      </p>
    </form>
  );
}
