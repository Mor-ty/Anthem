import type { Metadata } from "next";
import { connection } from "next/server";
import { redirect } from "next/navigation";

import { OnboardingWizard } from "@/features/onboarding/onboarding-wizard";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Artist onboarding",
};

// Auth check + DB reads — dynamic route.
export const instant = false;

export default async function OnboardingPage() {
  await connection();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/artist/login");
  }

  // Existing profiles go to the dashboard — except rejected artists, who
  // must be able to edit and resubmit.
  const { data: existing } = await supabase
    .from("artist_profiles")
    .select("id, verification_status")
    .eq("owner_id", user.id)
    .maybeSingle();

  if (existing && existing.verification_status !== "rejected") {
    redirect("/artist/dashboard");
  }

  const { data: genres } = await supabase
    .from("genres")
    .select("id, name")
    .order("name");

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-4 py-10 sm:px-6">
      <div>
        <h1 className="font-display text-3xl font-bold tracking-tight text-ink-900">
          Set up your artist profile
        </h1>
        <p className="mt-2 text-sm text-ink-500">
          Six quick steps between you and venue bookings across Pune.
        </p>
      </div>
      <OnboardingWizard genres={genres ?? []} />
    </div>
  );
}
