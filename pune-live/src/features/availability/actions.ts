"use server";

import { revalidatePath } from "next/cache";

import { blockedDateSchema } from "@/features/onboarding/schemas";
import { createClient } from "@/lib/supabase/server";
import type { ArtistBlockedDate } from "@/types/database";

export type BlockedDatesResult =
  | { ok: true; blocked_dates: ArtistBlockedDate[] }
  | { ok: false; error: string };

async function getOwnedArtistId(): Promise<
  { artistId: string } | { error: string }
> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Not authenticated" };

  const { data: artist } = await supabase
    .from("artist_profiles")
    .select("id")
    .eq("owner_id", user.id)
    .maybeSingle();
  if (!artist) return { error: "No artist profile found" };
  return { artistId: artist.id };
}

/**
 * Replace all blocked-date ranges for the current artist in one transaction
 * (delete + insert). RLS enforces ownership; the schema validates ranges.
 */
export async function saveBlockedDates(
  input: unknown
): Promise<BlockedDatesResult> {
  const parsed = blockedDateSchema
    .array()
    .max(365, "Too many blocked ranges")
    .safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid blocked dates",
    };
  }

  const owned = await getOwnedArtistId();
  if ("error" in owned) return { ok: false, error: owned.error };

  const supabase = await createClient();
  const { error: delError } = await supabase
    .from("artist_blocked_dates")
    .delete()
    .eq("artist_id", owned.artistId);
  if (delError) return { ok: false, error: delError.message };

  if (parsed.data.length > 0) {
    const { error: insError } = await supabase
      .from("artist_blocked_dates")
      .insert(
        parsed.data.map((d) => ({
          artist_id: owned.artistId,
          start_date: d.start_date,
          end_date: d.end_date,
          reason: d.reason ?? null,
        }))
      );
    if (insError) return { ok: false, error: insError.message };
  }

  revalidatePath("/artist/dashboard/availability");

  const { data } = await supabase
    .from("artist_blocked_dates")
    .select("*")
    .eq("artist_id", owned.artistId)
    .order("start_date");

  return { ok: true, blocked_dates: (data ?? []) as ArtistBlockedDate[] };
}
