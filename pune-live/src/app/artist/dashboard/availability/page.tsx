import type { Metadata } from "next";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { CalendarClock } from "lucide-react";

import { AvailabilityManager } from "@/features/availability/availability-manager";
import { createClient } from "@/lib/supabase/server";
import type { ArtistBlockedDate } from "@/types/database";

export const metadata: Metadata = {
  title: "Availability",
};

export const instant = false;

export default async function AvailabilityPage() {
  await connection();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/artist/login");

  const { data: artist } = await supabase
    .from("artist_profiles")
    .select("id")
    .eq("owner_id", user.id)
    .maybeSingle();

  if (!artist) redirect("/artist/onboarding");

  const { data: blocked } = await supabase
    .from("artist_blocked_dates")
    .select("*")
    .eq("artist_id", artist.id)
    .order("start_date");

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <div>
        <div className="flex items-center gap-2">
          <CalendarClock className="size-5 text-violet-600" />
          <h1 className="font-display text-2xl font-bold tracking-tight text-ink-900 sm:text-3xl">
            Availability calendar
          </h1>
        </div>
        <p className="mt-1.5 text-sm text-ink-500">
          You&apos;re generally open to booking enquiries. Block the dates you
          can&apos;t perform — everything else stays bookable. Blocked dates
          are private; venues only ever see free/busy.
        </p>
      </div>

      <AvailabilityManager
        initialBlocked={(blocked ?? []) as ArtistBlockedDate[]}
      />
    </div>
  );
}
