import { AuthShell } from "@/components/layout/auth-shell";

export default function VenueAuthLayout({ children }: { children: React.ReactNode }) {
  return <AuthShell role="venue">{children}</AuthShell>;
}
