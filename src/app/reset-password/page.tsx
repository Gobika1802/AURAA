"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getSupabaseBrowserClient } from "@/lib/supabase-browser";
import { Field, FormMessage, type ClientFormState } from "@/components/ui";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [state, setState] = useState<ClientFormState>({ ok: false, message: "" });
  const [pending, setPending] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPending(true);
    setState({ ok: false, message: "" });

    const fd = new FormData(e.currentTarget);
    const password = String(fd.get("password") || "");
    const confirm = String(fd.get("confirmPassword") || "");

    if (password !== confirm) {
      setPending(false);
      setState({ ok: false, message: "Passwords do not match." });
      return;
    }

    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setPending(false);
      setState({ ok: false, message: "Password reset is not connected yet." });
      return;
    }

    const { error } = await supabase.auth.updateUser({ password });
    setPending(false);
    if (error) {
      setState({
        ok: false,
        message: "This reset link may have expired. Please request a new one from the login page (Forgot password).",
      });
      return;
    }

    setState({ ok: true, message: "Password changed! Redirecting to login..." });
    await supabase.auth.signOut();
    setTimeout(() => router.push("/login"), 800);
  }

  return (
    <main className="container-shell py-14 sm:py-20">
      <div className="mx-auto max-w-md">
        <h1 className="font-display text-4xl font-bold text-white">Set new password</h1>
        <form onSubmit={onSubmit} className="panel mt-8 p-6 sm:p-8 space-y-5">
          <FormMessage state={state} />
          <Field label="New password" name="password" type="password" required placeholder="At least 6 characters" />
          <Field label="Confirm password" name="confirmPassword" type="password" required placeholder="Repeat password" />
          <button type="submit" disabled={pending} className="btn btn-primary w-full">
            {pending ? "Saving..." : "Save new password"}
          </button>
          <p className="text-center text-sm text-muted">
            <Link href="/login" className="text-accent hover:underline">Back to login</Link>
          </p>
        </form>
      </div>
    </main>
  );
}
