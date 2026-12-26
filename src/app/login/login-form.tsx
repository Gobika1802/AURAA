"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getSupabaseBrowserClient } from "@/lib/supabase-browser";
import { Field, FormMessage, type ClientFormState } from "@/components/ui";

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      <path
        fill="#FFC107"
        d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.6-.4-3.9z"
      />
      <path
        fill="#FF3D00"
        d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"
      />
      <path
        fill="#4CAF50"
        d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.7-3.4-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"
      />
      <path
        fill="#1976D2"
        d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C36.9 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9z"
      />
    </svg>
  );
}

function DiscordIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path
        fill="#5865F2"
        d="M20.317 4.37a19.79 19.79 0 00-4.885-1.515.074.074 0 00-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 00-5.487 0 12.64 12.64 0 00-.617-1.25.077.077 0 00-.079-.037A19.736 19.736 0 003.677 4.37a.07.07 0 00-.032.027C.533 9.046-.32 13.58.099 18.058a.082.082 0 00.031.056 19.9 19.9 0 005.993 3.03.078.078 0 00.084-.028c.462-.63.874-1.295 1.226-1.994a.076.076 0 00-.041-.106 13.107 13.107 0 01-1.872-.892.077.077 0 01-.008-.128c.126-.094.252-.192.372-.291a.074.074 0 01.078-.011c3.928 1.793 8.18 1.793 12.061 0a.074.074 0 01.079.01c.12.1.246.198.373.292a.077.077 0 01-.006.128 12.3 12.3 0 01-1.873.891.077.077 0 00-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 00.084.029 19.84 19.84 0 006.002-3.03.077.077 0 00.032-.055c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 00-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z"
      />
    </svg>
  );
}

function GitHubIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path
        fill="currentColor"
        d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12"
      />
    </svg>
  );
}

export function LoginForm({ captainEmail }: { captainEmail: string }) {
  const router = useRouter();
  const [state, setState] = useState<ClientFormState>({ ok: false, message: "" });
  const [pending, setPending] = useState(false);
  const [googlePending, setGooglePending] = useState(false);
  const [discordPending, setDiscordPending] = useState(false);
  const [githubPending, setGithubPending] = useState(false);

  // OAuth errors (e.g. cancelled consent) come back in the URL.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ""));
    const description = params.get("error_description") || hashParams.get("error_description");
    const code = params.get("error") || hashParams.get("error");
    if (description || code) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time OAuth error read from the URL on mount
      setState({
        ok: false,
        message: `Sign-in failed: ${(description || code || "").replace(/\+/g, " ")}`,
      });
    }
  }, []);

  async function onGoogleSignIn() {
    if (googlePending) return;
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setState({ ok: false, message: "Google login is not connected yet. Check Supabase env settings." });
      return;
    }
    setGooglePending(true);
    setState({ ok: false, message: "" });
    // Redirects to Google, then back to /dashboard — the existing session
    // handling (AppChrome listener + dashboard profile load) picks it up.
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/dashboard` },
    });
    setGooglePending(false);
    if (error) {
      setState({ ok: false, message: `Could not continue with Google: ${error.message}` });
    }
  }

  async function onDiscordSignIn() {
    if (discordPending) return;
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setState({ ok: false, message: "Discord login is not connected yet. Check Supabase env settings." });
      return;
    }
    setDiscordPending(true);
    setState({ ok: false, message: "" });
    // Redirects to Discord, then back to /dashboard — the existing session
    // handling (AppChrome listener + dashboard profile load) picks it up.
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "discord",
      options: { redirectTo: `${window.location.origin}/dashboard` },
    });
    setDiscordPending(false);
    if (error) {
      setState({ ok: false, message: `Could not continue with Discord: ${error.message}` });
    }
  }

  async function onGitHubSignIn() {
    if (githubPending) return;
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setState({ ok: false, message: "GitHub login is not connected yet. Check Supabase env settings." });
      return;
    }
    setGithubPending(true);
    setState({ ok: false, message: "" });
    // Redirects to GitHub, then back to /dashboard — the existing session
    // handling (AppChrome listener + dashboard profile load) picks it up.
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "github",
      options: { redirectTo: `${window.location.origin}/dashboard` },
    });
    setGithubPending(false);
    if (error) {
      setState({ ok: false, message: `Could not continue with GitHub: ${error.message}` });
    }
  }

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
      <div className="flex items-center gap-3" aria-hidden="true">
        <span className="h-px flex-1 bg-line" />
        <span className="text-xs uppercase tracking-wide text-muted">or</span>
        <span className="h-px flex-1 bg-line" />
      </div>
      <button
        type="button"
        onClick={onGoogleSignIn}
        disabled={googlePending}
        className="btn btn-secondary w-full"
      >
        <GoogleIcon />
        Continue with Google
      </button>
      <button
        type="button"
        onClick={onDiscordSignIn}
        disabled={discordPending}
        className="btn btn-secondary w-full"
      >
        <DiscordIcon />
        Continue with Discord
      </button>
      <button
        type="button"
        onClick={onGitHubSignIn}
        disabled={githubPending}
        className="btn btn-secondary w-full"
      >
        <GitHubIcon />
        Continue with GitHub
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
