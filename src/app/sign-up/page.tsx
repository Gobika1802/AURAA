import type { Metadata } from "next";
import { SignUpForm } from "./sign-up-form";

export const metadata: Metadata = { title: "Create account" };

export default function SignUpPage() {
  const captainEmail = process.env.CAPTAIN_EMAIL || "";

  return (
    <main className="container-shell py-14 sm:py-20">
      <div className="mx-auto max-w-md">
        <p className="section-kicker">Join AURA7F</p>
        <h1 className="font-display text-4xl font-bold text-white">Create your account</h1>
        <p className="mt-3 leading-7 text-muted">
          Anyone can create an account and login. Only Captain Basher can edit clan events.
        </p>
        <div className="mt-8">
          <SignUpForm captainEmail={captainEmail} />
        </div>
      </div>
    </main>
  );
}
