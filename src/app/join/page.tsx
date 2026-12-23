import type { Metadata } from "next";
import { JoinForm } from "./join-form";

export const metadata: Metadata = { title: "Join the Clan" };

export default function JoinPage() {
  return (
    <main className="container-shell py-14 sm:py-20">
      <div className="mx-auto max-w-2xl">
        <p className="section-kicker">Join AURA7F</p>
        <h1 className="font-display text-4xl font-bold text-white sm:text-5xl">Join the clan</h1>
        <p className="mt-4 leading-8 text-muted">
          Tell us about yourself. Applications are reviewed by Captain Basher — no account or login needed to apply.
        </p>
        <div className="mt-8">
          <JoinForm />
        </div>
      </div>
    </main>
  );
}
