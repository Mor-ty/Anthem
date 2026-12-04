"use client";

import { AppShell } from "@/components/layout/app-shell";
import type { Theme } from "@/lib/theme-shared";

/** Artist workspace shell. Thin wrapper kept so existing imports keep working. */
export function DashboardShell({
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
  pendingInvitations?: number;
}) {
  return (
    <AppShell role="artist" workspaceName={workspaceName} theme={theme} unreadNotifications={unreadNotifications} invitationBadge={pendingInvitations}>
      {children}
    </AppShell>
  );
}
