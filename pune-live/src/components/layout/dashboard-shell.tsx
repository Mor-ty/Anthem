"use client";

import { AppShell } from "@/components/layout/app-shell";

/** Artist workspace shell. Thin wrapper kept so existing imports keep working. */
export function DashboardShell({
  children,
  unreadNotifications = 0,
  pendingInvitations = 0,
}: {
  children: React.ReactNode;
  unreadNotifications?: number;
  pendingInvitations?: number;
}) {
  return (
    <AppShell role="artist" unreadNotifications={unreadNotifications} invitationBadge={pendingInvitations}>
      {children}
    </AppShell>
  );
}
