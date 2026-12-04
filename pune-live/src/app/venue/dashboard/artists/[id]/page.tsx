import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import {
  ArrowLeft,
  BadgeCheck,
  ExternalLink,
  Film,
  IndianRupee,
  MapPin,
  Music,
  Navigation,
  Send,
  Timer,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select } from "@/components/ui/select";
import { AvailabilityPill } from "@/features/discovery/availability-pill";
import { withinTravelRadius } from "@/features/discovery/filters";
import { DetailRow, MetaItem, TagList } from "@/features/discovery/ui";
import { getVenueCoords, listInvitableEvents } from "@/features/discovery/venue-data";
import { PERFORMANCE_FORMAT_LABELS } from "@/features/venue/constants";
import { requireRole } from "@/lib/auth/role";
import { formatBudget, formatDuration, formatEventDate, initials } from "@/lib/format";
import { signedPortfolioUrls } from "@/lib/storage";
import type {
  ArtistMember,
  ArtistPortfolioItem,
  DiscoverableArtist,
} from "@/types/database";

export const metadata: Metadata = { title: "Artist profile" };
export const instant = false;

const ACT_LABEL = { solo: "Solo artist", duo: "Duo", band: "Band" } as const;

export default async function VenueArtistDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await connection();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const sp = await searchParams;
  const { supabase } = await requireRole("venue");

  const { data } = await supabase.from("discoverable_artists").select("*").eq("id", id).maybeSingle();
  if (!data) notFound();
  const a = data as DiscoverableArtist;

  const [{ data: members }, { data: portfolio }, { data: extra }, events, venueCoords] =
    await Promise.all([
      supabase
        .from("artist_members")
        .select("id, name, role, instagram_url, youtube_url, profile_url, sort_order")
        .eq("artist_id", id)
        .order("sort_order"),
      supabase
        .from("artist_portfolio")
        .select("id, media_type, storage_path, external_url, title, sort_order")
        .eq("artist_id", id)
        .order("sort_order"),
      supabase.from("artist_profiles").select("equipment_required").eq("id", id).maybeSingle(),
      listInvitableEvents(supabase),
      getVenueCoords(supabase),
    ]);

  const items = (portfolio ?? []) as ArtistPortfolioItem[];
  const urls = await signedPortfolioUrls(supabase, items.map((p) => p.storage_path));
  const cover = a.cover_storage_path ? urls[a.cover_storage_path] : null;

  const eventId = typeof sp.event === "string" ? sp.event : undefined;
  const event = eventId ? (events.find((e) => e.id === eventId) ?? null) : null;

  let conflict: boolean | null = null;
  let alreadyInvited = false;
  if (event) {
    const [{ data: c }, { data: inv }] = await Promise.all([
      supabase.rpc("event_artist_conflicts", { p_event_id: event.id, p_artist_ids: [id] }),
      supabase
        .from("event_invitations")
        .select("id")
        .eq("event_request_id", event.id)
        .eq("artist_profile_id", id)
        .in("status", ["pending", "accepted"])
        .maybeSingle(),
    ]);
    conflict = ((c ?? []) as Array<{ has_conflict: boolean }>)[0]?.has_conflict ?? false;
    alreadyInvited = !!inv;
  }

  const target =
    event?.latitude != null && event?.longitude != null
      ? { lat: Number(event.latitude), lng: Number(event.longitude) }
      : venueCoords;
  const geo = withinTravelRadius(a, target);
  const equipmentRequired = (extra?.equipment_required as string[] | undefined) ?? [];

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      <Button asChild variant="ghost" size="sm" className="-ml-2 w-fit">
        <Link href={`/venue/dashboard/artists${event ? `?event=${event.id}` : ""}`}>
          <ArrowLeft className="size-4" /> All artists
        </Link>
      </Button>

      {/* Hero */}
      <section className="overflow-hidden rounded-3xl bg-ink-950 text-cream-50">
        <div className="relative h-44 sm:h-56">
          {cover ? (
            // eslint-disable-next-line @next/next/no-img-element -- short-lived signed URL
            <img src={cover} alt="" className="size-full object-cover opacity-70" />
          ) : (
            <div className="glow-violet texture-grain size-full" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-ink-950 via-ink-950/40 to-transparent" />
        </div>
        <div className="relative -mt-16 flex flex-col gap-5 px-6 pb-6 sm:-mt-20 sm:flex-row sm:items-end sm:justify-between sm:px-8 sm:pb-8">
          <div className="flex items-end gap-4">
            <div className="flex size-20 shrink-0 items-center justify-center rounded-2xl bg-violet-600 font-display text-2xl font-bold ring-4 ring-ink-950 sm:size-24">
              {initials(a.act_name)}
            </div>
            <div>
              <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-violet-300">
                <BadgeCheck className="size-3.5" /> Verified · {ACT_LABEL[a.act_type]}
              </p>
              <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">{a.act_name}</h1>
              <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 [&_span]:text-ink-200 [&_svg]:text-violet-300">
                {a.base_location && <MetaItem icon={MapPin}>{a.base_location}</MetaItem>}
                <MetaItem icon={IndianRupee}>
                  {a.minimum_fee || a.maximum_fee ? formatBudget(a.minimum_fee, a.maximum_fee) : "Pricing on request"}
                </MetaItem>
                {geo.distanceKm !== null && (
                  <MetaItem icon={Navigation}>{Math.round(geo.distanceKm)} km away</MetaItem>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="flex flex-col gap-6">
          <Card>
            <CardHeader>
              <CardTitle>About</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="whitespace-pre-line text-sm leading-relaxed text-ink-700">
                {a.bio ?? "This artist hasn't added a bio yet."}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Performance details</CardTitle>
            </CardHeader>
            <CardContent>
              <dl>
                <DetailRow label="Genres">
                  {a.genres.length ? <TagList items={a.genres} max={20} tone="violet" /> : "—"}
                </DetailRow>
                <DetailRow label="Formats">
                  {a.performance_formats.length ? (
                    <TagList items={a.performance_formats.map((f) => PERFORMANCE_FORMAT_LABELS[f] ?? f)} max={20} />
                  ) : (
                    "—"
                  )}
                </DetailRow>
                <DetailRow label="Typical set">
                  {formatDuration(a.performance_duration_minutes) ?? "To be discussed"}
                </DetailRow>
                <DetailRow label="Pricing">
                  {a.minimum_fee || a.maximum_fee ? formatBudget(a.minimum_fee, a.maximum_fee) : "On request"}
                </DetailRow>
                <DetailRow label="Brings own equipment">
                  {a.equipment_provided.length ? a.equipment_provided.join(", ") : "Not specified"}
                </DetailRow>
                <DetailRow label="Needs from venue">
                  {equipmentRequired.length ? equipmentRequired.join(", ") : "Not specified"}
                </DetailRow>
                <DetailRow label="Travel radius">
                  {a.travel_radius_km != null ? `Up to ${a.travel_radius_km} km` : "Not specified"}
                  {geo.reachable === false && (
                    <span className="ml-2 text-amber-700">· your location is outside this radius</span>
                  )}
                </DetailRow>
              </dl>
            </CardContent>
          </Card>

          {(members ?? []).length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Line-up</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="grid gap-3 sm:grid-cols-2">
                  {((members ?? []) as ArtistMember[]).map((m) => (
                    <li key={m.id} className="flex items-center gap-3 rounded-xl bg-cream-100 p-3">
                      <span className="flex size-9 items-center justify-center rounded-full bg-ink-900 text-xs font-semibold text-cream-50">
                        {initials(m.name)}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-ink-900">{m.name}</p>
                        {m.role && <p className="truncate text-xs text-ink-500">{m.role}</p>}
                      </div>
                      <div className="flex gap-1">
                        {[
                          ["Instagram", m.instagram_url],
                          ["YouTube", m.youtube_url],
                          ["Profile", m.profile_url],
                        ].map(([label, url]) =>
                          url ? (
                            <a
                              key={label}
                              href={url}
                              target="_blank"
                              rel="noopener noreferrer nofollow"
                              className="rounded-full px-2 py-1 text-xs font-medium text-violet-700 hover:bg-violet-50"
                            >
                              {label}
                            </a>
                          ) : null
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle>Portfolio</CardTitle>
            </CardHeader>
            <CardContent>
              {items.length === 0 ? (
                <p className="text-sm text-ink-500">No portfolio items yet.</p>
              ) : (
                <ul className="grid gap-3 sm:grid-cols-2">
                  {items.map((p) => {
                    const src = p.storage_path ? urls[p.storage_path] : null;
                    if (p.media_type === "image" && src) {
                      return (
                        <li key={p.id} className="overflow-hidden rounded-xl bg-ink-100">
                          {/* eslint-disable-next-line @next/next/no-img-element -- signed URL */}
                          <img src={src} alt={p.title ?? `${a.act_name} portfolio image`} className="aspect-video w-full object-cover" loading="lazy" />
                        </li>
                      );
                    }
                    if (p.media_type === "audio" && src) {
                      return (
                        <li key={p.id} className="rounded-xl bg-cream-100 p-3">
                          <p className="mb-2 text-sm font-medium text-ink-800">{p.title ?? "Audio sample"}</p>
                          <audio controls preload="none" src={src} className="w-full" />
                        </li>
                      );
                    }
                    if (p.media_type === "video" && src) {
                      return (
                        <li key={p.id} className="overflow-hidden rounded-xl bg-ink-950">
                          <video controls preload="none" src={src} className="aspect-video w-full" />
                        </li>
                      );
                    }
                    if (p.external_url) {
                      return (
                        <li key={p.id}>
                          <a
                            href={p.external_url}
                            target="_blank"
                            rel="noopener noreferrer nofollow"
                            className="flex items-center gap-3 rounded-xl border border-ink-100 p-3 text-sm transition-colors hover:border-violet-200 hover:bg-violet-50/40"
                          >
                            {p.media_type === "audio" ? (
                              <Music className="size-4 text-violet-600" />
                            ) : (
                              <Film className="size-4 text-violet-600" />
                            )}
                            <span className="min-w-0 flex-1 truncate font-medium text-ink-800">
                              {p.title ?? "Watch / listen"}
                            </span>
                            <ExternalLink className="size-3.5 text-ink-400" />
                          </a>
                        </li>
                      );
                    }
                    return null;
                  })}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Invite sidebar */}
        <aside className="flex h-fit flex-col gap-4 lg:sticky lg:top-24">
          <Card>
            <CardContent className="flex flex-col gap-4 p-5">
              <div>
                <p className="font-display text-lg font-semibold text-ink-900">Invite {a.act_name}</p>
                <p className="mt-1 text-sm text-ink-500">
                  Pick one of your published events. You can add a personal message on the next step.
                </p>
              </div>

              {event && (
                <div className="flex flex-col gap-2 rounded-xl bg-cream-100 p-3">
                  <p className="text-sm font-medium text-ink-800">{event.title}</p>
                  <p className="text-xs text-ink-500">{formatEventDate(event.event_date, "long")}</p>
                  {alreadyInvited ? (
                    <p className="text-xs font-medium text-emerald-700">Already invited to this event</p>
                  ) : (
                    conflict !== null && <AvailabilityPill hasConflict={conflict} />
                  )}
                </div>
              )}

              {events.length === 0 ? (
                <Button asChild variant="outline">
                  <Link href="/venue/dashboard/events/new">Create an event request first</Link>
                </Button>
              ) : event && !alreadyInvited ? (
                <Button asChild>
                  <Link href={`/venue/dashboard/events/${event.id}/invite?artists=${a.id}`}>
                    <Send className="size-4" /> Continue to invite
                  </Link>
                </Button>
              ) : (
                <form method="get" className="flex flex-col gap-2">
                  <Select name="event" defaultValue={event?.id ?? ""} aria-label="Choose event" required>
                    <option value="" disabled>
                      Choose an event…
                    </option>
                    {events.map((e) => (
                      <option key={e.id} value={e.id}>
                        {e.title} · {formatEventDate(e.event_date)}
                      </option>
                    ))}
                  </Select>
                  <Button type="submit" variant="outline">
                    Check availability
                  </Button>
                </form>
              )}
            </CardContent>
          </Card>

          <p className="flex items-start gap-2 px-1 text-xs text-ink-400">
            <Timer className="mt-0.5 size-3.5 shrink-0" />
            Artist calendars only show dates they&apos;ve blocked. Every invitation still needs the
            artist&apos;s confirmation.
          </p>
        </aside>
      </div>
    </div>
  );
}
