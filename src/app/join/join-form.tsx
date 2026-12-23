"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { getSupabaseBrowserClient } from "@/lib/supabase-browser";
import { Field, TextareaField, FormMessage, type ClientFormState } from "@/components/ui";

export function JoinForm() {
  const [state, setState] = useState<ClientFormState>({ ok: false, message: "" });
  const [pending, setPending] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPending(true);
    setState({ ok: false, message: "" });
    const formData = new FormData(e.currentTarget);
    const payload = {
      display_name: String(formData.get("displayName") || "").trim(),
      email: String(formData.get("email") || "").trim().toLowerCase(),
      discord_handle: String(formData.get("discordHandle") || "").trim(),
      favorite_games: String(formData.get("favoriteGames") || "").trim(),
      experience: String(formData.get("experience") || "").trim(),
      why_join: String(formData.get("whyJoin") || "").trim(),
      availability: String(formData.get("availability") || "").trim(),
      status: "PENDING",
    };

    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setPending(false);
      setState({ ok: false, message: "Applications are not connected yet. Please contact the captain directly." });
      return;
    }

    const { error } = await supabase.from("applications").insert(payload);
    setPending(false);
    if (error) {
      setState({ ok: false, message: "Could not submit your application right now. Please try again later." });
      return;
    }
    e.currentTarget.reset();
    setState({ ok: true, message: "Application submitted! Captain Basher will review it and get back to you." });
  }

  return (
    <form onSubmit={onSubmit} className="panel p-6 sm:p-8 space-y-5">
      <FormMessage state={state} />
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Display name" name="displayName" required placeholder="Your name / gamertag" />
        <Field label="Email" name="email" type="email" required placeholder="you@example.com" />
        <Field label="Discord username" name="discordHandle" placeholder="e.g. @yourname" />
        <Field label="Availability" name="availability" placeholder="e.g. Weekends, evenings" />
      </div>
      <Field label="Favorite games / domains" name="favoriteGames" required placeholder="What do you play or learn?" />
      <TextareaField label="Experience" name="experience" required rows={4} placeholder="Tell us about your experience..." />
      <TextareaField label="Why do you want to join AURA7F?" name="whyJoin" required rows={4} placeholder="Why the clan, why now..." />
      <button type="submit" disabled={pending} className="btn btn-primary w-full">
        {pending ? "Submitting..." : "Submit application"}
      </button>
      <p className="text-center text-sm text-muted">
        Already a member? <Link href="/members" className="text-accent hover:underline">View members</Link>
      </p>
    </form>
  );
}
