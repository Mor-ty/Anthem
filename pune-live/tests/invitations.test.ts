import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  canTransition,
  COPY,
  INVITATION_TRANSITIONS,
  mapInvitationError,
  respondSchema,
  sendInvitationsSchema,
} from "@/features/invitations/rules";

// ---------------------------------------------------------------------------
// Server-action tests use a fake Supabase client so we can assert that
// authorization happens before any RPC call and that inputs are validated.
// ---------------------------------------------------------------------------

const state: {
  user: { id: string } | null;
  role: string | null;
  rpcCalls: Array<{ fn: string; args: unknown }>;
  rpcResult: { data: unknown; error: { message: string } | null };
} = { user: null, role: null, rpcCalls: [], rpcResult: { data: null, error: null } };

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({
    auth: { getUser: async () => ({ data: { user: state.user } }) },
    from: () => ({
      select: () => ({
        eq: () => ({
          maybeSingle: async () => ({ data: state.role ? { role: state.role } : null }),
        }),
      }),
    }),
    rpc: async (fn: string, args: unknown) => {
      state.rpcCalls.push({ fn, args });
      return state.rpcResult;
    },
  }),
}));

const { sendInvitations, respondToInvitation, withdrawInvitation, checkInvitationConflicts } =
  await import("@/features/invitations/actions");

const EVENT = "123e4567-e89b-42d3-a456-426614174000";
const A1 = "223e4567-e89b-42d3-a456-426614174000";
const A2 = "323e4567-e89b-42d3-a456-426614174000";
const INV = "423e4567-e89b-42d3-a456-426614174000";

beforeEach(() => {
  state.user = { id: "u1" };
  state.role = "venue";
  state.rpcCalls = [];
  state.rpcResult = { data: [], error: null };
});

describe("invitation state machine", () => {
  it("allows only the documented transitions", () => {
    expect(canTransition("pending", "accepted")).toBe(true);
    expect(canTransition("pending", "declined")).toBe(true);
    expect(canTransition("pending", "withdrawn")).toBe(true);
    expect(canTransition("pending", "expired")).toBe(true);
    expect(canTransition("accepted", "withdrawn")).toBe(true);
  });

  it("rejects invalid transitions", () => {
    expect(canTransition("accepted", "declined")).toBe(false);
    expect(canTransition("accepted", "pending")).toBe(false);
    expect(canTransition("declined", "accepted")).toBe(false);
    expect(canTransition("withdrawn", "pending")).toBe(false);
    expect(canTransition("expired", "accepted")).toBe(false);
  });

  it("terminal states have no exits", () => {
    for (const s of ["declined", "withdrawn", "expired"] as const) {
      expect(INVITATION_TRANSITIONS[s]).toEqual([]);
    }
  });
});

describe("required copy", () => {
  it("uses the agreed wording", () => {
    expect(COPY.conflict).toBe("Marked unavailable for this date");
    expect(COPY.noConflict).toBe(
      "No calendar conflict detected — artist confirmation required."
    );
    expect(COPY.acceptConflictConfirm).toBe(
      "You previously marked this date as unavailable. Are you sure you want to accept this invitation?"
    );
  });
});

describe("sendInvitationsSchema", () => {
  it("accepts multiple artists with optional messages", () => {
    const r = sendInvitationsSchema.safeParse({
      eventId: EVENT,
      artists: [{ artistId: A1, message: "  Hi!  " }, { artistId: A2 }],
      acknowledgeConflicts: false,
    });
    expect(r.success).toBe(true);
    if (r.success) expect(r.data.artists[0].message).toBe("Hi!");
  });

  it("rejects duplicates, empty lists and oversize batches", () => {
    expect(
      sendInvitationsSchema.safeParse({
        eventId: EVENT,
        artists: [{ artistId: A1 }, { artistId: A1 }],
        acknowledgeConflicts: true,
      }).success
    ).toBe(false);
    expect(
      sendInvitationsSchema.safeParse({ eventId: EVENT, artists: [], acknowledgeConflicts: true })
        .success
    ).toBe(false);
    const many = Array.from({ length: 26 }, (_, i) => ({
      artistId: `123e4567-e89b-42d3-a456-4266141740${String(i).padStart(2, "0")}`,
    }));
    expect(
      sendInvitationsSchema.safeParse({ eventId: EVENT, artists: many, acknowledgeConflicts: true })
        .success
    ).toBe(false);
  });

  it("rejects messages over 1000 characters", () => {
    expect(
      sendInvitationsSchema.safeParse({
        eventId: EVENT,
        artists: [{ artistId: A1, message: "x".repeat(1001) }],
        acknowledgeConflicts: false,
      }).success
    ).toBe(false);
  });
});

describe("respondSchema", () => {
  it("only allows accept / decline", () => {
    expect(respondSchema.safeParse({ invitationId: INV, response: "accept" }).success).toBe(true);
    expect(respondSchema.safeParse({ invitationId: INV, response: "withdraw" }).success).toBe(false);
  });
});

describe("mapInvitationError", () => {
  it("maps known database errors to codes", () => {
    expect(mapInvitationError("CONFLICT_ACK_REQUIRED").code).toBe("CONFLICT_ACK_REQUIRED");
    expect(mapInvitationError("CONFLICT_CONFIRM_REQUIRED").code).toBe("CONFLICT_CONFIRM_REQUIRED");
    expect(mapInvitationError("Event not found").code).toBe("NOT_FOUND");
    expect(mapInvitationError("This invitation has already been accepted").code).toBe("INVALID_STATE");
    expect(mapInvitationError("Invalid invitation transition: declined -> accepted").code).toBe(
      "INVALID_STATE"
    );
  });

  it("never leaks unknown internal errors", () => {
    const m = mapInvitationError('relation "secret_table" does not exist');
    expect(m.code).toBe("UNKNOWN");
    expect(m.message).not.toContain("secret_table");
  });
});

describe("server action authorization", () => {
  const validSend = { eventId: EVENT, artists: [{ artistId: A1 }], acknowledgeConflicts: false };

  it("unauthenticated users cannot send invitations", async () => {
    state.user = null;
    const r = await sendInvitations(validSend);
    expect(r.ok).toBe(false);
    expect(state.rpcCalls).toHaveLength(0);
  });

  it("artists cannot send invitations", async () => {
    state.role = "artist";
    const r = await sendInvitations(validSend);
    expect(r.ok).toBe(false);
    expect(state.rpcCalls).toHaveLength(0);
  });

  it("venues cannot respond to invitations", async () => {
    state.role = "venue";
    const r = await respondToInvitation({ invitationId: INV, response: "accept" });
    expect(r.ok).toBe(false);
    expect(state.rpcCalls).toHaveLength(0);
  });

  it("artists cannot withdraw or check conflicts", async () => {
    state.role = "artist";
    expect((await withdrawInvitation({ invitationId: INV })).ok).toBe(false);
    expect((await checkInvitationConflicts({ eventId: EVENT, artistIds: [A1] })).ok).toBe(false);
    expect(state.rpcCalls).toHaveLength(0);
  });

  it("invalid input is rejected before any database call", async () => {
    const r = await sendInvitations({ eventId: "not-a-uuid", artists: [], acknowledgeConflicts: false });
    expect(r.ok).toBe(false);
    expect(state.rpcCalls).toHaveLength(0);
  });

  it("venue send passes only validated fields — venue id comes from auth", async () => {
    state.rpcResult = {
      data: [{ artist_id: A1, invitation_id: INV, outcome: "sent", availability_conflict: false }],
      error: null,
    };
    const r = await sendInvitations({ ...validSend, venueId: "attacker-venue" });
    expect(r.ok).toBe(true);
    expect(state.rpcCalls).toEqual([
      {
        fn: "send_event_invitations",
        args: {
          p_event_id: EVENT,
          p_artists: [{ artist_id: A1, message: null }],
          p_acknowledge_conflicts: false,
        },
      },
    ]);
  });

  it("surfaces the conflict-acknowledgement requirement as a code", async () => {
    state.rpcResult = { data: null, error: { message: "CONFLICT_ACK_REQUIRED" } };
    const r = await sendInvitations(validSend);
    expect(r).toMatchObject({ ok: false, code: "CONFLICT_ACK_REQUIRED" });
  });

  it("artist accept with conflict confirmation is forwarded", async () => {
    state.role = "artist";
    state.rpcResult = { data: "accepted", error: null };
    const r = await respondToInvitation({ invitationId: INV, response: "accept", confirmConflict: true });
    expect(r).toEqual({ ok: true, status: "accepted" });
    expect(state.rpcCalls[0]).toEqual({
      fn: "respond_to_invitation",
      args: { p_invitation_id: INV, p_response: "accept", p_confirm_conflict: true },
    });
  });
});
