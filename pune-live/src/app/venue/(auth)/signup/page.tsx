import type { Metadata } from "next";

import { SignupForm } from "@/features/auth/signup-form";

export const metadata: Metadata = {
  title: "Join as a venue",
};

export default function VenueSignupPage() {
  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="font-display text-3xl font-bold tracking-tight text-ink-900">
          Bring live music to your venue
        </h1>
        <p className="mt-2 text-sm text-ink-500">
          Free to join. Post event requests and get matched with Pune artists.
        </p>
      </div>
      <SignupForm role="venue" />
    </div>
  );
}
