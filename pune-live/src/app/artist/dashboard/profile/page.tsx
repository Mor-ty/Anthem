import type { Metadata } from "next";
import { UserRound } from "lucide-react";

import { EmptyState } from "@/features/dashboard/empty-state";

export const metadata: Metadata = {
  title: "Profile",
};

export default function ProfilePage() {
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-ink-900 sm:text-3xl">
          Profile
        </h1>
        <p className="mt-1.5 text-sm text-ink-500">
          Your public artist profile — the page venues see when booking.
        </p>
      </div>
      <EmptyState
        icon={UserRound}
        title="Profile editor coming soon"
        description="The profile builder — genres, media, pricing and availability — is on the way. Your account is ready for it."
      />
    </div>
  );
}
