import type { Metadata } from "next";
import { connection } from "next/server";

import { PageHeader } from "@/components/layout/page-header";
import { ArtistNotificationList } from "@/features/notifications/role-lists";
import { requireRole } from "@/lib/auth/role";
import type { AppNotification } from "@/types/database";

export const metadata: Metadata = { title: "Notifications" };
export const instant = false;

export default async function ArtistNotificationsPage() {
  await connection();
  const { supabase, userId } = await requireRole("artist");
  const { data, error } = await supabase
    .from("notifications")
    .select("*")
    .eq("recipient_id", userId)
    .order("created_at", { ascending: false })
    .limit(100);
  if (error) throw new Error("Failed to load notifications");

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <PageHeader eyebrow="Inbox" title="Notifications" />
      <ArtistNotificationList items={(data ?? []) as AppNotification[]} />
    </div>
  );
}
