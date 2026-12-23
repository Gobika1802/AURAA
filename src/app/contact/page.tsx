import type { Metadata } from "next";
import { ContactForm } from "./contact-form";

export const metadata: Metadata = { title: "Contact" };

export default function ContactPage() {
  return (
    <main className="container-shell py-14 sm:py-20">
      <div className="mx-auto max-w-2xl">
        <p className="section-kicker">Contact AURA7F</p>
        <h1 className="font-display text-4xl font-bold text-white sm:text-5xl">Contact us</h1>
        <p className="mt-4 leading-8 text-muted">
          Questions about events, joining, or anything clan-related? Send a message — no login needed.
        </p>
        <div className="mt-8">
          <ContactForm />
        </div>
      </div>
    </main>
  );
}
