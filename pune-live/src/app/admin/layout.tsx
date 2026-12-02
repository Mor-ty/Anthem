import { connection } from "next/server";

import { AdminShell } from "@/components/layout/admin-shell";
import { requireAdmin } from "@/lib/auth/admin";

// Reads the session + profile on every request.
export const instant = false;

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await connection();
  const { profile } = await requireAdmin();

  return (
    <AdminShell adminName={profile.full_name ?? "Founder"}>
      {children}
    </AdminShell>
  );
}
