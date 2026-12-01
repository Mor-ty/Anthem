import { DashboardShell } from "@/components/layout/dashboard-shell";

export default function ArtistDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <DashboardShell>{children}</DashboardShell>;
}
