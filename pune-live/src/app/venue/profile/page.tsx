import type { Metadata } from "next";
import { connection } from "next/server";
import { redirect } from "next/navigation";

import { VenueShell } from "@/components/layout/venue-shell";
import { VenueProfileForm } from "@/features/venue/venue-profile-form";
import { loadShellCounts } from "@/lib/shell-counts";
import { readTheme } from "@/lib/theme";
import { createClient } from "@/lib/supabase/server";
import type { VenuePerformance, VenueProfile } from "@/types/database";

export const metadata: Metadata = {
  title: "Venue profile",
};

export const instant = false;

export default async function VenueProfilePage() {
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

  const { data: venue } = await supabase
    .from("venue_profiles")
    .select("*")
    .eq("owner_id", user.id)
    .maybeSingle();

  if (!venue) redirect("/venue/onboarding");

  const { data: performances } = await supabase
    .from("venue_performances")
    .select("*")
    .eq("venue_id", venue.id)
    .order("sort_order", { ascending: true });

  const counts = await loadShellCounts(supabase, user.id, "venue");

  return (
    <VenueShell workspaceName={venue.business_name} theme={await readTheme()} unreadNotifications={counts.unread} pendingInvitations={counts.invitationBadge}>
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-ink-900 sm:text-3xl">
            Venue profile
          </h1>
          <p className="mt-1.5 text-sm text-ink-500">
            Keep your venue details up to date — contact info stays private and
            is only shared with artists you match with.
          </p>
        </div>
        <div className="rounded-3xl border border-ink-100 bg-white p-5 shadow-sm sm:p-8">
          <VenueProfileForm
            initial={venue as VenueProfile}
            initialPerformances={(performances ?? []) as VenuePerformance[]}
            submitLabel="Save changes"
          />
        </div>
      </div>
    </VenueShell>
  );
}
