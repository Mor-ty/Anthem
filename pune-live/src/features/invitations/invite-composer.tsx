"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MessageSquarePlus, Plus, Send, Trash2, TriangleAlert } from "lucide-react";

import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Textarea } from "@/components/ui/input";
import { toast } from "@/components/ui/toast";
import { AvailabilityPill } from "@/features/discovery/availability-pill";
import type { ArtistCardData } from "@/features/discovery/artist-grid";
import { writeSelection } from "@/features/discovery/artist-grid";
import { checkInvitationConflicts, sendInvitations } from "@/features/invitations/actions";
import { formatBudget, initials } from "@/lib/format";
import { cn } from "@/lib/utils";

/**
 * Shortlist → messages → confirmation → send.
 * The server re-checks conflicts on "Review" and again inside the send RPC;
 * the UI's own state is never trusted for authorization or availability.
 */
export function InviteComposer({
  eventId,
  eventTitle,
  initialArtists,
  budgetMax,
}: {
  eventId: string;
  eventTitle: string;
  initialArtists: ArtistCardData[];
  budgetMax: number | null;
}) {
  const router = useRouter();
  const [artists, setArtists] = useState(initialArtists);
  const [sharedMessage, setSharedMessage] = useState("");
  const [personal, setPersonal] = useState<Record<string, string>>({});
  const [openMsg, setOpenMsg] = useState<Record<string, boolean>>({});
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [acknowledged, setAcknowledged] = useState(false);
  const [checking, startCheck] = useTransition();
  const [sending, startSend] = useTransition();

  const sendable = useMemo(() => artists.filter((a) => !a.alreadyInvited), [artists]);
  const conflicted = sendable.filter((a) => a.hasConflict);

  // Keep the directory shortlist in sync with edits made here.
  useEffect(() => {
    writeSelection(eventId, artists.map((a) => a.id));
  }, [artists, eventId]);

  function remove(id: string) {
    setArtists((prev) => prev.filter((a) => a.id !== id));
  }

  function review() {
    startCheck(async () => {
      const res = await checkInvitationConflicts({
        eventId,
        artistIds: sendable.map((a) => a.id),
      });
      if (!res.ok) {
        toast.error("Couldn't check availability", res.error);
        return;
      }
      setArtists((prev) =>
        prev.map((a) =>
          res.conflicts[a.id] ? { ...a, hasConflict: res.conflicts[a.id].hasConflict } : a
        )
      );
      setAcknowledged(false);
      setConfirmOpen(true);
    });
  }

  function send() {
    startSend(async () => {
      const res = await sendInvitations({
        eventId,
        acknowledgeConflicts: acknowledged,
        artists: sendable.map((a) => ({
          artistId: a.id,
          message: (openMsg[a.id] ? personal[a.id] : sharedMessage) || undefined,
        })),
      });

      if (!res.ok) {
        if (res.code === "CONFLICT_ACK_REQUIRED") {
          // A conflict appeared between review and send — re-check.
          setConfirmOpen(false);
          toast.warning("Availability changed", "Please review the updated availability.");
          review();
          return;
        }
        toast.error("Invitations not sent", res.error);
        return;
      }

      const sent = res.results.filter((r) => r.outcome === "sent").length;
      const dup = res.results.filter((r) => r.outcome === "already_invited").length;
      const skipped = res.results.filter((r) => r.outcome === "not_eligible").length;

      setConfirmOpen(false);
      writeSelection(eventId, []);

      if (sent > 0) {
        toast.success(
          `${sent} invitation${sent === 1 ? "" : "s"} sent`,
          "Artists have been notified in-app. You'll be notified when they respond."
        );
      }
      if (dup > 0) toast.info(`${dup} already invited`, "Those artists already have an active invitation.");
      if (skipped > 0) {
        toast.warning(`${skipped} not sent`, "Some artists are no longer available on Pune Live.");
      }
      router.push(`/venue/dashboard/events/${eventId}`);
      router.refresh();
    });
  }

  if (artists.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-ink-200 bg-white p-10 text-center">
        <p className="font-display text-lg font-semibold text-ink-900">Your shortlist is empty</p>
        <p className="mt-1 text-sm text-ink-500">Browse verified artists and add them to this event.</p>
        <Button asChild className="mt-4">
          <Link href={`/venue/dashboard/artists?event=${eventId}`}>
            <Plus className="size-4" /> Find artists
          </Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col gap-2 rounded-2xl border border-ink-100 bg-white p-5">
        <label htmlFor="shared-message" className="text-sm font-semibold text-ink-900">
          Message to all artists <span className="font-normal text-ink-400">(optional)</span>
        </label>
        <Textarea
          id="shared-message"
          maxLength={1000}
          placeholder="Tell artists about the crowd, the vibe and what you're looking for."
          value={sharedMessage}
          onChange={(e) => setSharedMessage(e.target.value)}
        />
        <p className="text-right text-xs text-ink-400">{sharedMessage.length}/1000</p>
      </section>

      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold text-ink-900">
            Shortlist <span className="text-ink-400">({artists.length})</span>
          </h2>
          <Button asChild variant="outline" size="sm">
            <Link href={`/venue/dashboard/artists?event=${eventId}`}>
              <Plus className="size-4" /> Add artists
            </Link>
          </Button>
        </div>

        <ul className="flex flex-col gap-3">
          {artists.map((a) => {
            const overBudget = budgetMax !== null && a.minimum_fee !== null && a.minimum_fee > budgetMax;
            return (
              <li
                key={a.id}
                className={cn(
                  "rounded-2xl border bg-white p-4 sm:p-5",
                  a.alreadyInvited ? "border-ink-100 opacity-70" : "border-ink-100"
                )}
              >
                <div className="flex flex-wrap items-start gap-4">
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-ink-900 text-sm font-semibold text-cream-50">
                    {initials(a.act_name)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/venue/dashboard/artists/${a.id}?event=${eventId}`}
                      className="font-semibold text-ink-900 hover:text-violet-800"
                    >
                      {a.act_name}
                    </Link>
                    <p className="text-sm text-ink-500">
                      {a.genres.slice(0, 3).join(" · ") || "—"} ·{" "}
                      {a.minimum_fee || a.maximum_fee ? formatBudget(a.minimum_fee, a.maximum_fee) : "Pricing on request"}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {a.alreadyInvited ? (
                        <span className="text-xs font-medium text-emerald-700">
                          Already has an active invitation — will be skipped
                        </span>
                      ) : (
                        a.hasConflict !== undefined && <AvailabilityPill hasConflict={a.hasConflict} />
                      )}
                      {overBudget && (
                        <span className="rounded-lg bg-cream-100 px-2.5 py-1 text-xs text-ink-600 ring-1 ring-cream-300">
                          Starting fee above your budget
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    {!a.alreadyInvited && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setOpenMsg((m) => ({ ...m, [a.id]: !m[a.id] }))}
                        aria-expanded={!!openMsg[a.id]}
                      >
                        <MessageSquarePlus className="size-4" />
                        <span className="hidden sm:inline">{openMsg[a.id] ? "Use shared message" : "Personal message"}</span>
                      </Button>
                    )}
                    <Button variant="ghost" size="icon" onClick={() => remove(a.id)} aria-label={`Remove ${a.act_name}`}>
                      <Trash2 className="size-4 text-ink-400" />
                    </Button>
                  </div>
                </div>
                {openMsg[a.id] && !a.alreadyInvited && (
                  <Textarea
                    className="mt-3"
                    maxLength={1000}
                    placeholder={`A personal note for ${a.act_name}`}
                    value={personal[a.id] ?? ""}
                    onChange={(e) => setPersonal((p) => ({ ...p, [a.id]: e.target.value }))}
                  />
                )}
              </li>
            );
          })}
        </ul>
      </section>

      <div className="sticky bottom-4 z-10 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-ink-950 px-5 py-3 text-cream-50 shadow-2xl">
        <p className="text-sm">
          {sendable.length === 0
            ? "Everyone here is already invited."
            : `Ready to invite ${sendable.length} artist${sendable.length === 1 ? "" : "s"}`}
        </p>
        <Button onClick={review} disabled={checking || sendable.length === 0}>
          <Send className="size-4" />
          {checking ? "Checking availability…" : "Review & send"}
        </Button>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title={`Send ${sendable.length} invitation${sendable.length === 1 ? "" : "s"}?`}
        description={`For “${eventTitle}”. Each artist is invited separately and responds on their own.`}
        confirmLabel={sending ? "Sending…" : "Send invitations"}
        pending={sending}
        confirmDisabled={conflicted.length > 0 && !acknowledged}
        onConfirm={send}
      >
        <ul className="flex max-h-64 flex-col gap-2 overflow-y-auto">
          {sendable.map((a) => (
            <li key={a.id} className="flex flex-col gap-1.5 rounded-xl bg-white p-3 ring-1 ring-ink-100">
              <span className="text-sm font-semibold text-ink-900">{a.act_name}</span>
              <AvailabilityPill hasConflict={!!a.hasConflict} />
            </li>
          ))}
        </ul>
        {conflicted.length > 0 && (
          <label className="flex gap-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-900 ring-1 ring-amber-200">
            <TriangleAlert className="mt-0.5 size-4 shrink-0" />
            <span className="flex-1">
              {conflicted.length === 1
                ? `${conflicted[0].act_name} has`
                : `${conflicted.length} artists have`}{" "}
              marked this date unavailable. They&apos;ll be told you invited them in case plans changed.
              <span className="mt-2 flex items-center gap-2 font-medium">
                <input
                  type="checkbox"
                  checked={acknowledged}
                  onChange={(e) => setAcknowledged(e.target.checked)}
                  className="size-4 accent-violet-600"
                />
                I understand — send anyway
              </span>
            </span>
          </label>
        )}
        <p className="text-xs text-ink-500">
          Sending an invitation doesn&apos;t book anyone — each artist still needs to confirm.
        </p>
      </ConfirmDialog>
    </div>
  );
}
