import type { Metadata } from "next";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Login" };

export default function LoginPage() {
  // Server-read env (not NEXT_PUBLIC) so the captain email stays server-side config.
  const captainEmail = process.env.CAPTAIN_EMAIL || "";

  return (
    <main className="container-shell py-14 sm:py-20">
      <div className="mx-auto max-w-md">
        <h1 className="font-display text-4xl font-bold text-white">Login</h1>
        <div className="mt-8">
          <LoginForm captainEmail={captainEmail} />
        </div>
      </div>
    </main>
  );
}
