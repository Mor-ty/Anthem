import type { createClient } from "@/lib/supabase/server";

type Supabase = Awaited<ReturnType<typeof createClient>>;

/**
 * Counts shown in the sidebar and notification bell. Shared by every layout
 * that renders a workspace shell so they can't drift apart.
 */
export async function loadShellCounts(
  supabase: Supabase,
  userId: string,
  role: "artist" | "venue"
): Promise<{ unread: number; invitationBadge: number }> {
  const unreadQuery = supabase
    .from("notifications")
    .select("id", { count: "exact", head: true })
    .eq("recipient_id", userId)
    .is("read_at", null);

  if (role === "artist") {
    const [{ count: unread }, { count: pending }] = await Promise.all([
      unreadQuery,
      supabase
        .from("artist_invitation_inbox")
        .select("id", { count: "exact", head: true })
        .eq("status", "pending")
        .eq("is_past", false),
    ]);
    return { unread: unread ?? 0, invitationBadge: pending ?? 0 };
  }

  const [{ count: unread }, { count: responses }] = await Promise.all([
    unreadQuery,
    supabase
      .from("notifications")
      .select("id", { count: "exact", head: true })
      .eq("recipient_id", userId)
      .is("read_at", null)
      .in("type", ["invitation_accepted", "invitation_declined"]),
  ]);
  return { unread: unread ?? 0, invitationBadge: responses ?? 0 };
}
