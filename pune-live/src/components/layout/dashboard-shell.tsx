"use client";

import { AppShell } from "@/components/layout/app-shell";

/** Artist workspace shell. Thin wrapper kept so existing imports keep working. */
export function DashboardShell({
  children,
  workspaceName,
  unreadNotifications = 0,
  pendingInvitations = 0,
}: {
  children: React.ReactNode;
  workspaceName?: string;
  unreadNotifications?: number;
  pendingInvitations?: number;
}) {
  return (
    <AppShell role="artist" workspaceName={workspaceName} surface="console" unreadNotifications={unreadNotifications} invitationBadge={pendingInvitations}>
      {children}
    </AppShell>
  );
}
