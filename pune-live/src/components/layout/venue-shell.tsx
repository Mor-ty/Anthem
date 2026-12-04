"use client";

import { AppShell } from "@/components/layout/app-shell";

/** Venue workspace shell. Thin wrapper kept so existing imports keep working. */
export function VenueShell({
  children,
  workspaceName,
  unreadNotifications = 0,
  pendingInvitations = 0,
}: {
  children: React.ReactNode;
  workspaceName?: string;
  unreadNotifications?: number;
  /** Responses the venue hasn't read yet (accepted / declined). */
  pendingInvitations?: number;
}) {
  return (
    <AppShell role="venue" workspaceName={workspaceName} unreadNotifications={unreadNotifications} invitationBadge={pendingInvitations}>
      {children}
    </AppShell>
  );
}
