import type { Metadata } from "next";

import { SignupForm } from "@/features/auth/signup-form";

export const metadata: Metadata = {
  title: "Join as an artist",
};

export default function SignupPage() {
  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="font-display text-3xl font-bold tracking-tight text-ink-900">
          Create your artist profile
        </h1>
        <p className="mt-2 text-sm text-ink-500">
          Free to join. Get discovered by venues across Pune.
        </p>
      </div>
      <SignupForm />
    </div>
  );
}
