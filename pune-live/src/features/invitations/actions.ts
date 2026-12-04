"use server";

import { revalidatePath } from "next/cache";

import { authorizeAction } from "@/lib/auth/role";
import {
  conflictCheckSchema,
  invitationIdSchema,
  mapInvitationError,
  respondSchema,
  sendInvitationsSchema,
  type InvitationErrorCode,
} from "@/features/invitations/rules";
import type { ConflictDetails, SendInvitationResultRow } from "@/types/database";

type Fail = { ok: false; error: string; code?: InvitationErrorCode };

export type ConflictCheckResult =
  | {
      ok: true;
      conflicts: Record<string, { hasConflict: boolean; details: ConflictDetails | null }>;
    }
  | Fail;

/**
 * Authoritative, server-side conflict check for the venue's own event.
 * The database function re-verifies event ownership.
 */
export async function checkInvitationConflicts(input: unknown): Promise<ConflictCheckResult> {
  const parsed = conflictCheckSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Invalid selection" };

  const auth = await authorizeAction("venue");
  if (!auth.ok) return auth;

  const { data, error } = await auth.ctx.supabase.rpc("event_artist_conflicts", {
    p_event_id: parsed.data.eventId,
    p_artist_ids: parsed.data.artistIds,
  });
  if (error) {
    const m = mapInvitationError(error.message);
    return { ok: false, error: m.message, code: m.code };
  }

  const conflicts: Record<string, { hasConflict: boolean; details: ConflictDetails | null }> = {};
  for (const row of (data ?? []) as Array<{
    artist_id: string;
    has_conflict: boolean;
    conflict_details: ConflictDetails | null;
  }>) {
    conflicts[row.artist_id] = {
      hasConflict: row.has_conflict,
      details: row.conflict_details,
    };
  }
  return { ok: true, conflicts };
}

export type SendInvitationsResult =
  | { ok: true; results: SendInvitationResultRow[] }
  | Fail;

/** Send one or many invitations. Venue identity comes from auth, not input. */
export async function sendInvitations(input: unknown): Promise<SendInvitationsResult> {
  const parsed = sendInvitationsSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid invitation" };
  }

  const auth = await authorizeAction("venue");
  if (!auth.ok) return auth;

  const { eventId, artists, acknowledgeConflicts } = parsed.data;
  const { data, error } = await auth.ctx.supabase.rpc("send_event_invitations", {
    p_event_id: eventId,
    p_artists: artists.map((a) => ({ artist_id: a.artistId, message: a.message ?? null })),
    p_acknowledge_conflicts: acknowledgeConflicts,
  });

  if (error) {
    const m = mapInvitationError(error.message);
    return { ok: false, error: m.message, code: m.code };
  }

  revalidatePath(`/venue/dashboard/events/${eventId}`);
  revalidatePath("/venue/dashboard/invitations");
  return { ok: true, results: (data ?? []) as SendInvitationResultRow[] };
}

export type RespondResult = { ok: true; status: "accepted" | "declined" } | Fail;

/** Artist accepts / declines their own invitation. */
export async function respondToInvitation(input: unknown): Promise<RespondResult> {
  const parsed = respondSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Invalid response" };

  const auth = await authorizeAction("artist");
  if (!auth.ok) return auth;

  const { data, error } = await auth.ctx.supabase.rpc("respond_to_invitation", {
    p_invitation_id: parsed.data.invitationId,
    p_response: parsed.data.response,
    p_confirm_conflict: parsed.data.confirmConflict,
  });

  if (error) {
    const m = mapInvitationError(error.message);
    return { ok: false, error: m.message, code: m.code };
  }

  revalidatePath("/artist/dashboard/invitations");
  revalidatePath("/artist/dashboard");
  return { ok: true, status: data as "accepted" | "declined" };
}

export type WithdrawResult = { ok: true } | Fail;

/** Venue withdraws a pending or accepted invitation for its own event. */
export async function withdrawInvitation(input: unknown): Promise<WithdrawResult> {
  const parsed = invitationIdSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Invalid invitation" };

  const auth = await authorizeAction("venue");
  if (!auth.ok) return auth;

  const { error } = await auth.ctx.supabase.rpc("withdraw_invitation", {
    p_invitation_id: parsed.data.invitationId,
  });
  if (error) {
    const m = mapInvitationError(error.message);
    return { ok: false, error: m.message, code: m.code };
  }

  revalidatePath("/venue/dashboard/invitations");
  revalidatePath("/venue/dashboard/events", "layout");
  return { ok: true };
}
