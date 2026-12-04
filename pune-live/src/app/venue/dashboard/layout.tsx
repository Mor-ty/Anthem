import { connection } from "next/server";
import { redirect } from "next/navigation";

import { VenueShell } from "@/components/layout/venue-shell";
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
    .select("id")
    .maybeSingle();

  if (!venue) redirect("/venue/onboarding");

  const [{ count: unread }, { count: unreadResponses }] = await Promise.all([
    supabase
      .from("notifications")
      .select("id", { count: "exact", head: true })
      .eq("recipient_id", user.id)
      .is("read_at", null),
    supabase
      .from("notifications")
      .select("id", { count: "exact", head: true })
      .eq("recipient_id", user.id)
      .is("read_at", null)
      .in("type", ["invitation_accepted", "invitation_declined"]),
  ]);

  return (
    <VenueShell
      unreadNotifications={unread ?? 0}
      pendingInvitations={unreadResponses ?? 0}
    >
      {children}
    </VenueShell>
  );
}
