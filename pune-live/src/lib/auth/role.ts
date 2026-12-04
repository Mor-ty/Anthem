import { cache } from "react";
import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";
import type { UserRole } from "@/types/database";

type Supabase = Awaited<ReturnType<typeof createClient>>;

export interface RoleContext {
  supabase: Supabase;
  userId: string;
  role: UserRole;
}

const LOGIN: Record<Exclude<UserRole, "admin">, string> = {
  artist: "/artist/login",
  venue: "/venue/login",
};

const HOME: Record<UserRole, string> = {
  artist: "/artist/dashboard",
  venue: "/venue/dashboard",
  admin: "/admin/dashboard",
};

/** Read the caller's role from the database (never from the client). */
const loadRole = cache(async () => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { supabase, user: null, role: null as UserRole | null };
  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();
  return { supabase, user, role: (profile?.role ?? null) as UserRole | null };
});

/**
 * Page guard: unauthenticated → that role's login; wrong role → their own
 * dashboard. Use in every role-specific page in addition to the layout guard
 * (layouts are not re-run on every client navigation).
 */
export async function requireRole(role: "artist" | "venue"): Promise<RoleContext> {
  const { supabase, user, role: actual } = await loadRole();
  if (!user) redirect(LOGIN[role]);
  if (actual !== role) redirect(actual ? HOME[actual] : LOGIN[role]);
  return { supabase, userId: user.id, role };
}

/**
 * Server-action guard: returns an error instead of redirecting so actions
 * can respond with a toast-friendly message.
 */
export async function authorizeAction(
  role: "artist" | "venue"
): Promise<{ ok: true; ctx: RoleContext } | { ok: false; error: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Please sign in again." };
  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();
  if (profile?.role !== role) {
    return { ok: false, error: "You don't have permission to do that." };
  }
  return { ok: true, ctx: { supabase, userId: user.id, role } };
}
