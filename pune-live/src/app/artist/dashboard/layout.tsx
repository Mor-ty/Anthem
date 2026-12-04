import { connection } from "next/server";
import { redirect } from "next/navigation";

import { DashboardShell } from "@/components/layout/dashboard-shell";
import { createClient } from "@/lib/supabase/server";

// Auth guard reads cookies() — this route is dynamic by definition.
export const instant = false;

export default async function ArtistDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await connection();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/artist/login");
  }

  // Route users to their own dashboard if they signed in from the wrong portal.
  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  if (profile?.role === "admin") redirect("/admin/dashboard");
  if (profile?.role === "venue") redirect("/venue/dashboard");

  // Artists must complete onboarding before reaching the dashboard.
  const { data: artist } = await supabase
    .from("artist_profiles")
    .select("id")
    .eq("owner_id", user.id)
    .maybeSingle();

  if (!artist) {
    redirect("/artist/onboarding");
  }

  const [{ count: unread }, { count: pendingInvites }] = await Promise.all([
    supabase
      .from("notifications")
      .select("id", { count: "exact", head: true })
      .eq("recipient_id", user.id)
      .is("read_at", null),
    supabase
      .from("artist_invitation_inbox")
      .select("id", { count: "exact", head: true })
      .eq("status", "pending")
      .eq("is_past", false),
  ]);

  return (
    <DashboardShell
      unreadNotifications={unread ?? 0}
      pendingInvitations={pendingInvites ?? 0}
    >
      {children}
    </DashboardShell>
  );
}
