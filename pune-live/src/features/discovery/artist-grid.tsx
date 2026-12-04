"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, IndianRupee, MapPin, Navigation, Send, Users, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { AvailabilityPill } from "@/features/discovery/availability-pill";
import { MetaItem, TagList } from "@/features/discovery/ui";
import { MAX_INVITES_PER_BATCH } from "@/features/invitations/rules";
import { PERFORMANCE_FORMAT_LABELS } from "@/features/venue/constants";
import { formatBudget, initials } from "@/lib/format";
import { cn } from "@/lib/utils";

export interface ArtistCardData {
  id: string;
  act_name: string;
  act_type: "solo" | "duo" | "band";
  bio: string | null;
  base_location: string | null;
  minimum_fee: number | null;
  maximum_fee: number | null;
  performance_formats: string[];
  genres: string[];
  portfolio_count: number;
  coverUrl: string | null;
  distanceKm: number | null;
  reachable: boolean | null;
  /** undefined = no event selected; otherwise the server-side conflict check. */
  hasConflict?: boolean;
  /** Already has an active invitation for the selected event. */
  alreadyInvited?: boolean;
}

const ACT_LABEL = { solo: "Solo", duo: "Duo", band: "Band" } as const;

export function selectionKey(eventId: string) {
  return `pl:invite-shortlist:${eventId}`;
}

export function readSelection(eventId: string): string[] {
  try {
    const raw = window.sessionStorage.getItem(selectionKey(eventId));
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}

export function writeSelection(eventId: string, ids: string[]) {
  try {
    window.sessionStorage.setItem(selectionKey(eventId), JSON.stringify(ids));
  } catch {
    /* storage unavailable — selection just won't persist across pages */
  }
}

/**
 * Venue artist directory grid. With an event selected, cards become
 * selectable and a shortlist bar lets the venue review and invite in bulk.
 * The shortlist survives filtering and pagination (sessionStorage).
 */
export function ArtistGrid({
  artists,
  eventId,
  eventTitle,
}: {
  artists: ArtistCardData[];
  eventId?: string;
  eventTitle?: string;
}) {
  const router = useRouter();
  const [selected, setSelected] = useState<string[]>([]);

  useEffect(() => {
    // Restore the shortlist from sessionStorage (external store) on mount.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (eventId) setSelected(readSelection(eventId));
  }, [eventId]);

  function toggle(id: string) {
    if (!eventId) return;
    setSelected((prev) => {
      const next = prev.includes(id)
        ? prev.filter((x) => x !== id)
        : prev.length >= MAX_INVITES_PER_BATCH
          ? prev
          : [...prev, id];
      writeSelection(eventId, next);
      return next;
    });
  }

  function clear() {
    if (!eventId) return;
    writeSelection(eventId, []);
    setSelected([]);
  }

  const profileHref = (id: string) =>
    `/venue/dashboard/artists/${id}${eventId ? `?event=${eventId}` : ""}`;

  return (
    <>
      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {artists.map((a) => {
          const isSelected = selected.includes(a.id);
          const selectable = !!eventId && !a.alreadyInvited;
          return (
            <li key={a.id}>
              <article
                className={cn(
                  "flex h-full flex-col overflow-hidden rounded-2xl border bg-white shadow-[0_1px_2px_rgb(11_17_32/0.04)] transition-all",
                  isSelected
                    ? "border-violet-400 ring-2 ring-violet-500/30"
                    : "border-ink-100 hover:border-violet-200"
                )}
              >
                <div className="relative h-32 bg-ink-900">
                  {a.coverUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element -- short-lived signed URL
                    <img
                      src={a.coverUrl}
                      alt=""
                      className="size-full object-cover opacity-90"
                      loading="lazy"
                    />
                  ) : (
                    <div className="texture-grain glow-violet flex size-full items-center justify-center">
                      <span className="font-display text-3xl font-bold text-cream-50/90">
                        {initials(a.act_name)}
                      </span>
                    </div>
                  )}
                  <span className="absolute left-3 top-3 rounded-full bg-ink-950/70 px-2.5 py-0.5 text-[11px] font-semibold text-cream-50 backdrop-blur">
                    {ACT_LABEL[a.act_type]}
                  </span>
                  {selectable && (
                    <button
                      type="button"
                      onClick={() => toggle(a.id)}
                      aria-pressed={isSelected}
                      aria-label={isSelected ? `Remove ${a.act_name} from shortlist` : `Add ${a.act_name} to shortlist`}
                      className={cn(
                        "absolute right-3 top-3 flex size-8 items-center justify-center rounded-full border-2 transition-colors",
                        isSelected
                          ? "border-violet-500 bg-violet-600 text-cream-50"
                          : "border-cream-50/80 bg-ink-950/40 text-transparent hover:bg-ink-950/60"
                      )}
                    >
                      <Check className="size-4" />
                    </button>
                  )}
                </div>

                <div className="flex flex-1 flex-col gap-3 p-5">
                  <div>
                    <Link
                      href={profileHref(a.id)}
                      className="font-display text-lg font-semibold text-ink-900 hover:text-violet-800"
                    >
                      {a.act_name}
                    </Link>
                    {a.bio && <p className="mt-1 line-clamp-2 text-sm text-ink-500">{a.bio}</p>}
                  </div>

                  <div className="flex flex-col gap-1.5">
                    {a.base_location && <MetaItem icon={MapPin}>{a.base_location}</MetaItem>}
                    <MetaItem icon={IndianRupee}>
                      {a.minimum_fee || a.maximum_fee
                        ? formatBudget(a.minimum_fee, a.maximum_fee)
                        : "Pricing on request"}
                    </MetaItem>
                    {a.distanceKm !== null && (
                      <MetaItem icon={Navigation}>
                        {a.distanceKm < 1 ? "<1" : Math.round(a.distanceKm)} km away
                        {a.reachable === false && " · outside travel radius"}
                      </MetaItem>
                    )}
                  </div>

                  <TagList items={a.genres} tone="violet" max={3} />
                  <TagList
                    items={a.performance_formats.map((f) => PERFORMANCE_FORMAT_LABELS[f] ?? f)}
                    max={3}
                  />

                  <div className="mt-auto flex flex-col gap-3 pt-2">
                    {a.hasConflict !== undefined && !a.alreadyInvited && (
                      <AvailabilityPill hasConflict={a.hasConflict} compact />
                    )}
                    {a.alreadyInvited && (
                      <span className="text-xs font-medium text-emerald-700">
                        Already invited to {eventTitle ?? "this event"}
                      </span>
                    )}
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs text-ink-400">
                        {a.portfolio_count > 0
                          ? `${a.portfolio_count} portfolio item${a.portfolio_count === 1 ? "" : "s"}`
                          : "No portfolio yet"}
                      </span>
                      <Button asChild size="sm" variant="outline">
                        <Link href={profileHref(a.id)}>View profile</Link>
                      </Button>
                    </div>
                  </div>
                </div>
              </article>
            </li>
          );
        })}
      </ul>

      {eventId && selected.length > 0 && (
        <div className="sticky bottom-4 z-20 mx-auto flex w-full max-w-3xl flex-wrap items-center justify-between gap-3 rounded-2xl bg-ink-950 px-4 py-3 text-cream-50 shadow-2xl sm:px-5">
          <p className="flex items-center gap-2 text-sm">
            <Users className="size-4 text-violet-300" />
            <span>
              <span className="font-semibold">{selected.length}</span> shortlisted
              {eventTitle ? ` for ${eventTitle}` : ""}
            </span>
          </p>
          <div className="flex items-center gap-2">
            <Button variant="ghost-light" size="sm" onClick={clear}>
              <X className="size-4" /> Clear
            </Button>
            <Button
              size="sm"
              onClick={() =>
                router.push(`/venue/dashboard/events/${eventId}/invite?artists=${selected.join(",")}`)
              }
            >
              <Send className="size-4" /> Review & invite
            </Button>
          </div>
        </div>
      )}
    </>
  );
}
