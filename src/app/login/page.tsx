import type { Metadata } from "next";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Login" };

export default function LoginPage() {
  return (
    <main className="container-shell py-14 sm:py-20">
      <div className="mx-auto max-w-md">
        <h1 className="font-display text-4xl font-bold text-white">Login</h1>
        <div className="mt-8">
          <LoginForm />
        </div>
      </div>
    </main>
  );
}
