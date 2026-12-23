"use client";

import { useState, type FormEvent } from "react";
import { getSupabaseBrowserClient } from "@/lib/supabase-browser";
import { Field, TextareaField, FormMessage, type ClientFormState } from "@/components/ui";

export function ContactForm() {
  const [state, setState] = useState<ClientFormState>({ ok: false, message: "" });
  const [pending, setPending] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPending(true);
    setState({ ok: false, message: "" });
    const formData = new FormData(e.currentTarget);
    const payload = {
      name: String(formData.get("name") || "").trim(),
      email: String(formData.get("email") || "").trim().toLowerCase(),
      subject: String(formData.get("subject") || "").trim(),
      message: String(formData.get("message") || "").trim(),
      status: "NEW",
    };

    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setPending(false);
      setState({ ok: false, message: "Messages are not connected yet. Please try again later." });
      return;
    }

    const { error } = await supabase.from("contact_messages").insert(payload);
    setPending(false);
    if (error) {
      setState({ ok: false, message: "Could not send your message right now. Please try again later." });
      return;
    }
    e.currentTarget.reset();
    setState({ ok: true, message: "Message sent. Thanks for reaching out!" });
  }

  return (
    <form onSubmit={onSubmit} className="panel p-6 sm:p-8 space-y-5">
      <FormMessage state={state} />
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Name" name="name" required placeholder="Your name" />
        <Field label="Email" name="email" type="email" required placeholder="you@example.com" />
      </div>
      <Field label="Subject" name="subject" required placeholder="What is this about?" />
      <TextareaField label="Message" name="message" required rows={6} placeholder="Write your message..." />
      <button type="submit" disabled={pending} className="btn btn-primary w-full">
        {pending ? "Sending..." : "Send message"}
      </button>
    </form>
  );
}
