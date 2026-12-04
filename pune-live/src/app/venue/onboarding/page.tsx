import type { Metadata } from "next";
import { connection } from "next/server";
import { redirect } from "next/navigation";

import { VenueProfileForm } from "@/features/venue/venue-profile-form";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Venue onboarding",
};

export const instant = false;

export default async function VenueOnboardingPage() {
  await connection();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/venue/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  if (profile?.role === "admin") redirect("/admin/dashboard");
  if (profile?.role === "artist") redirect("/artist/dashboard");

  const { data: existing } = await supabase
    .from("venue_profiles")
    .select("*")
    .maybeSingle();

  if (existing) redirect("/venue/dashboard");

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-4 py-10 sm:px-6">
      <div>
        <h1 className="font-display text-3xl font-bold tracking-tight text-ink-900">
          Set up your venue
        </h1>
        <p className="mt-2 text-sm text-ink-500">
          Tell us about your space — you can post your first event request right
          after this.
        </p>
      </div>
      <div className="rounded-3xl border border-ink-100 bg-white p-5 shadow-sm sm:p-8">
        <VenueProfileForm submitLabel="Create venue profile" />
      </div>
    </div>
  );
}
