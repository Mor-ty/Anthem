import type { Metadata } from "next";

import { AdminShell } from "@/components/layout/admin-shell";
import { requireAdmin } from "@/lib/auth/admin";

export const metadata: Metadata = {
  title: {
    default: "Admin",
    template: "%s · Pune Live Admin",
  },
};

export const instant = false;

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireAdmin();
  return <AdminShell>{children}</AdminShell>;
}
