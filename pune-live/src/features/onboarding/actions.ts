"use server";

import { redirect } from "next/navigation";

import { onboardingPayloadSchema } from "@/features/onboarding/schemas";
import { createClient } from "@/lib/supabase/server";

export type SubmitResult =
  | { ok: true; artistId: string }
  | { ok: false; error: string };

/**
 * Validates and submits the complete artist onboarding payload via the
 * submit_artist_onboarding Postgres RPC (single transaction).
 */
export async function submitArtistOnboarding(
  input: unknown
): Promise<SubmitResult> {
  const parsed = onboardingPayloadSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid onboarding data",
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/artist/login");
  }

  const { data, error } = await supabase.rpc("submit_artist_onboarding", {
    p_data: parsed.data,
  });

  if (error) {
    return { ok: false, error: error.message };
  }

  return { ok: true, artistId: data as string };
}
