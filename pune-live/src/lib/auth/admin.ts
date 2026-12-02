import { cache } from "react";
import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/types/database";

export interface AdminContext {
  supabase: Awaited<ReturnType<typeof createClient>>;
  userId: string;
  profile: Profile;
}

/**
 * Server-side admin guard. Every /admin route must call this (directly or via
 * the admin layout). It never trusts client-provided roles — it re-reads the
 * profile row on every request.
 *
 * - Unauthenticated → /artist/login
 * - Authenticated non-admin → /artist/dashboard
 */
export const requireAdmin = cache(async (): Promise<AdminContext> => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/artist/login");
  }

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  if (error || !profile || profile.role !== "admin") {
    redirect("/artist/dashboard");
  }

  return { supabase, userId: user.id, profile: profile as Profile };
});
