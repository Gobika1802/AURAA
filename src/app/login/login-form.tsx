"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getSupabaseBrowserClient } from "@/lib/supabase-browser";
import { Field, FormMessage, type ClientFormState } from "@/components/ui";

export function LoginForm({ captainEmail }: { captainEmail: string }) {
  const router = useRouter();
  const [state, setState] = useState<ClientFormState>({ ok: false, message: "" });
  const [pending, setPending] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPending(true);
    setState({ ok: false, message: "" });

    const formData = new FormData(e.currentTarget);
    const email = String(formData.get("email") || "").trim().toLowerCase();
    const password = String(formData.get("password") || "");

    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setPending(false);
      setState({ ok: false, message: "Login is not connected yet. Check Supabase env settings." });
      return;
    }

    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error || !data.user) {
      setPending(false);
      let message = "Invalid email or password. Please check your email and password (password is case-sensitive) and try again.";
      if (error?.code === "email_not_confirmed") {
        message = "Please confirm your email first — check your inbox for the confirmation link, then login.";
      } else if (error?.code === "over_request_rate_limit") {
        message = "Too many login attempts. Please wait a minute and try again.";
      } else if (error?.message && !error.message.toLowerCase().includes("invalid login credentials")) {
        message = error.message;
      }
      setState({ ok: false, message });
      return;
    }

    // Anyone can login. Only Captain Basher gets /admin (event editing);
    // everyone else goes to their dashboard.
    setPending(false);
    const isCaptain = Boolean(
      captainEmail && data.user.email?.toLowerCase() === captainEmail.toLowerCase(),
    );
    router.push(isCaptain ? "/admin" : "/dashboard");
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="panel p-6 sm:p-8 space-y-5">
      <FormMessage state={state} />
      <Field label="Email" name="email" type="email" required placeholder="you@example.com" />
      <Field label="Password" name="password" type="password" required placeholder="Your password" />
      <button type="submit" disabled={pending} className="btn btn-primary w-full">
        {pending ? "Signing in..." : "Login"}
      </button>
      <div className="flex items-center justify-between text-sm">
        <button
          type="button"
          className="text-accent hover:underline font-semibold"
          onClick={async (e) => {
            const form = e.currentTarget.form;
            const emailValue = String(form?.querySelector<HTMLInputElement>('input[name="email"]')?.value || "").trim().toLowerCase();
            if (!emailValue || !emailValue.includes("@")) {
              setState({ ok: false, message: "Enter your email above first, then click Forgot password." });
              return;
            }
            const supabase = getSupabaseBrowserClient();
            if (!supabase) {
              setState({ ok: false, message: "Password reset is not connected yet." });
              return;
            }
            const { error } = await supabase.auth.resetPasswordForEmail(emailValue, {
              redirectTo: `${window.location.origin}/reset-password`,
            });
            setState(
              error
                ? { ok: false, message: error.message }
                : { ok: true, message: "Password reset email sent. Check your inbox and open the link." },
            );
          }}
        >
          Forgot password?
        </button>
        <span className="text-muted">
          No account?{" "}
          <Link href="/sign-up" className="text-accent hover:underline font-semibold">Create new account</Link>
        </span>
      </div>
    </form>
  );
}
