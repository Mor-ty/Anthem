"use client";

import { AppShell } from "@/components/layout/app-shell";

/** Venue workspace shell. Thin wrapper kept so existing imports keep working. */
export function VenueShell({
  children,
  unreadNotifications = 0,
  pendingInvitations = 0,
}: {
  children: React.ReactNode;
  unreadNotifications?: number;
  /** Responses the venue hasn't read yet (accepted / declined). */
  pendingInvitations?: number;
}) {
  return (
    <AppShell role="venue" unreadNotifications={unreadNotifications} invitationBadge={pendingInvitations}>
      {children}
    </AppShell>
  );
}
