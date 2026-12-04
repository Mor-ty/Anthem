"use client";

import { AppShell } from "@/components/layout/app-shell";
import type { Theme } from "@/lib/theme-shared";

/** Venue workspace shell. Thin wrapper kept so existing imports keep working. */
export function VenueShell({
  children,
  workspaceName,
  theme = null,
  unreadNotifications = 0,
  pendingInvitations = 0,
}: {
  children: React.ReactNode;
  workspaceName?: string;
  theme?: Theme | null;
  unreadNotifications?: number;
  /** Responses the venue hasn't read yet (accepted / declined). */
  pendingInvitations?: number;
}) {
  return (
    <AppShell role="venue" workspaceName={workspaceName} theme={theme} unreadNotifications={unreadNotifications} invitationBadge={pendingInvitations}>
      {children}
    </AppShell>
  );
}
