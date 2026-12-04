import { connection } from "next/server";
import { redirect } from "next/navigation";

import { VenueShell } from "@/components/layout/venue-shell";
import { loadShellCounts } from "@/lib/shell-counts";
import { readTheme } from "@/lib/theme";
import { createClient } from "@/lib/supabase/server";

export const instant = false;

export default async function VenueDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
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
    .select("id, business_name")
    .maybeSingle();

  if (!venue) redirect("/venue/onboarding");

  const counts = await loadShellCounts(supabase, user.id, "venue");

  return (
    <VenueShell
      theme={await readTheme()}
      workspaceName={venue.business_name as string}
      unreadNotifications={counts.unread}
      pendingInvitations={counts.invitationBadge}
    >
      {children}
    </VenueShell>
  );
}
