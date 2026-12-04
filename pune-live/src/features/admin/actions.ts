"use server";

import { revalidatePath } from "next/cache";

import { adminReviewSchema } from "@/features/admin/schemas";
import { requireAdmin } from "@/lib/auth/admin";

export type ReviewResult = { ok: true } | { ok: false; error: string };

/**
 * Apply an admin review decision (approve / reject / suspend) via the
 * admin_review_artist RPC, which enforces the admin check in Postgres and
 * writes an audit log row in the same transaction.
 */
export async function reviewArtist(input: unknown): Promise<ReviewResult> {
  const parsed = adminReviewSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid review input",
    };
  }

  const { supabase } = await requireAdmin();
  const { error } = await supabase.rpc("admin_review_artist", {
    p_artist_id: parsed.data.artist_id,
    p_action: parsed.data.action,
    p_reason: parsed.data.reason || null,
  });

  if (error) return { ok: false, error: error.message };

  revalidatePath("/admin/artists");
  revalidatePath(`/admin/artists/${parsed.data.artist_id}`);
  revalidatePath("/admin/dashboard");
  return { ok: true };
}
