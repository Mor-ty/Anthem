import type { Metadata } from "next";

import { LoginForm } from "@/features/auth/login-form";

export const metadata: Metadata = {
  title: "Artist login",
};

export default function LoginPage() {
  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="font-display text-3xl font-bold tracking-tight text-ink-900">
          Welcome back
        </h1>
        <p className="mt-2 text-sm text-ink-500">
          Sign in to manage your gigs and profile.
        </p>
      </div>
      <LoginForm />
    </div>
  );
}
