import { z } from "zod";

import type { InvitationStatus } from "@/types/database";

/**
 * Invitation rules shared by the UI and server actions. The database is the
 * authority (see migration 20261205000001); these mirror it so the UI can
 * hide impossible actions and show precise copy.
 */

export const INVITATION_TRANSITIONS: Record<InvitationStatus, InvitationStatus[]> = {
  pending: ["accepted", "declined", "withdrawn", "expired"],
  accepted: ["withdrawn"],
  declined: [],
  withdrawn: [],
  expired: [],
};

export function canTransition(from: InvitationStatus, to: InvitationStatus): boolean {
  return INVITATION_TRANSITIONS[from].includes(to);
}

export const INVITATION_STATUS_LABELS: Record<InvitationStatus, string> = {
  pending: "Awaiting response",
  accepted: "Accepted",
  declined: "Declined",
  withdrawn: "Withdrawn",
  expired: "Expired",
};

export const INVITATION_STATUS_BADGE: Record<
  InvitationStatus,
  "warning" | "success" | "outline" | "dark" | "secondary"
> = {
  pending: "warning",
  accepted: "success",
  declined: "outline",
  withdrawn: "dark",
  expired: "secondary",
};

/** Required product copy (spec 3C–3F). */
export const COPY = {
  conflict: "Marked unavailable for this date",
  noConflict: "No calendar conflict detected — artist confirmation required.",
  acceptConflictConfirm:
    "You previously marked this date as unavailable. Are you sure you want to accept this invitation?",
  acceptedNotBooking:
    "Accepting tells the venue you're interested and available. It is not a confirmed booking yet.",
} as const;

export const MAX_INVITES_PER_BATCH = 25;

export const sendInvitationsSchema = z.object({
  eventId: z.string().uuid(),
  artists: z
    .array(
      z.object({
        artistId: z.string().uuid(),
        message: z
          .string()
          .trim()
          .max(1000, "Messages can be up to 1000 characters")
          .optional()
          .transform((v) => (v ? v : undefined)),
      })
    )
    .min(1, "Select at least one artist")
    .max(MAX_INVITES_PER_BATCH, `You can invite up to ${MAX_INVITES_PER_BATCH} artists at a time`)
    .refine(
      (list) => new Set(list.map((a) => a.artistId)).size === list.length,
      "Each artist can only be selected once"
    ),
  acknowledgeConflicts: z.boolean(),
});

export type SendInvitationsInput = z.input<typeof sendInvitationsSchema>;

export const respondSchema = z.object({
  invitationId: z.string().uuid(),
  response: z.enum(["accept", "decline"]),
  confirmConflict: z.boolean().default(false),
});

export const invitationIdSchema = z.object({ invitationId: z.string().uuid() });

export const conflictCheckSchema = z.object({
  eventId: z.string().uuid(),
  artistIds: z.array(z.string().uuid()).min(1).max(100),
});

/**
 * Map Postgres exception text from the RPCs to user-facing messages and
 * machine-readable codes. Unknown errors get a generic message so internal
 * details never leak to the browser.
 */
export type InvitationErrorCode =
  | "CONFLICT_ACK_REQUIRED"
  | "CONFLICT_CONFIRM_REQUIRED"
  | "NOT_FOUND"
  | "INVALID_STATE"
  | "FORBIDDEN"
  | "UNKNOWN";

const KNOWN: Array<[RegExp, InvitationErrorCode, string | null]> = [
  [/CONFLICT_ACK_REQUIRED/, "CONFLICT_ACK_REQUIRED", "Some artists marked this date unavailable. Review and confirm to continue."],
  [/CONFLICT_CONFIRM_REQUIRED/, "CONFLICT_CONFIRM_REQUIRED", COPY.acceptConflictConfirm],
  [/Event not found|Invitation not found/, "NOT_FOUND", null],
  [/Only venues can send invitations|Not authenticated/, "FORBIDDEN", null],
  [/already been (accepted|declined|withdrawn|expired)/, "INVALID_STATE", null],
  [/Invalid invitation transition/, "INVALID_STATE", "That change isn't allowed for this invitation."],
  [/published events|already passed|no longer open|has expired|Select at least one artist|up to 25 artists|Too many artists/, "INVALID_STATE", null],
];

export function mapInvitationError(message: string | undefined | null): {
  code: InvitationErrorCode;
  message: string;
} {
  const text = message ?? "";
  for (const [re, code, friendly] of KNOWN) {
    if (re.test(text)) return { code, message: friendly ?? text };
  }
  return { code: "UNKNOWN", message: "Something went wrong. Please try again." };
}
