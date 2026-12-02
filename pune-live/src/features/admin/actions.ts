"use server";

import { revalidatePath } from "next/cache";

import { reviewArtistSchema } from "@/features/admin/schemas";
import { requireAdmin } from "@/lib/auth/admin";

export type ReviewResult = { ok: true } | { ok: false; error: string };

/**
 * Approve / reject / suspend an artist. All authorization and audit logging
 * happen inside the admin_review_artist Postgres RPC; this action only
 * validates input and re-checks admin server-side.
 */
export async function reviewArtist(input: unknown): Promise<ReviewResult> {
  const parsed = reviewArtistSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid input",
    };
  }

  const { artistId, action, reason } = parsed.data;

  if (action === "reject" && (!reason || reason.trim().length < 3)) {
    return { ok: false, error: "A rejection reason is required (min 3 chars)" };
  }

  const { supabase } = await requireAdmin();

  const { error } = await supabase.rpc("admin_review_artist", {
    p_artist_id: artistId,
    p_action: action,
    p_reason: reason?.trim() || null,
  });

  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath("/admin/artists");
  revalidatePath(`/admin/artists/${artistId}`);
  revalidatePath("/admin/dashboard");
  revalidatePath("/artist/dashboard");

  return { ok: true };
}
