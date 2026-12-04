import { AuthShell } from "@/components/layout/auth-shell";

export default function ArtistAuthLayout({ children }: { children: React.ReactNode }) {
  return <AuthShell role="artist">{children}</AuthShell>;
}
