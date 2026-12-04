import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { ExternalLink, MapPin, Music, Pencil } from "lucide-react";

import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { IdentityTile } from "@/components/ui/identity-tile";
import { StatusChip, type StatusTone } from "@/components/ui/status-chip";
import { EmptyState } from "@/features/dashboard/empty-state";
import { TagList } from "@/features/discovery/ui";
import { PERFORMANCE_FORMAT_LABELS } from "@/features/venue/constants";
import { formatBudget, formatDuration } from "@/lib/format";
import { requireRole } from "@/lib/auth/role";
import { signedPortfolioUrls } from "@/lib/storage";
import type { ArtistPortfolioItem, ArtistProfile, VerificationStatus } from "@/types/database";

export const metadata: Metadata = { title: "Profile" };
export const instant = false;

const STATUS: Record<VerificationStatus, { tone: StatusTone; label: string }> = {
  pending: { tone: "waiting", label: "In review" },
  verified: { tone: "success", label: "Verified" },
  rejected: { tone: "danger", label: "Changes requested" },
  suspended: { tone: "muted", label: "Suspended" },
};
const ACT = { solo: "Solo artist", duo: "Duo", band: "Band" } as const;

type Member = { id: string; name: string; role: string | null };
type GenreRow = { genres: { name: string } | { name: string }[] | null };

export default async function ArtistProfilePage() {
  await connection();
  const { supabase, userId } = await requireRole("artist");

  const { data } = await supabase.from("artist_profiles").select("*").eq("owner_id", userId).maybeSingle();
  const a = data as ArtistProfile | null;

  if (!a) {
    return (
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
        <PageHeader title="Profile" />
        <EmptyState
          icon={Music}
          title="Create your artist profile"
          description="Tell venues who you are, what you play and what you charge."
          action={
            <Button asChild>
              <Link href="/artist/onboarding">Set up profile</Link>
            </Button>
          }
        />
      </div>
    );
  }

  const [{ data: genreRows }, { data: members }, { data: portfolio }] = await Promise.all([
    supabase.from("artist_genres").select("genres(name)").eq("artist_id", a.id),
    supabase.from("artist_members").select("id, name, role").eq("artist_id", a.id).order("sort_order"),
    supabase
      .from("artist_portfolio")
      .select("id, media_type, storage_path, external_url, title, sort_order")
      .eq("artist_id", a.id)
      .order("sort_order"),
  ]);

  const genres = ((genreRows ?? []) as unknown as GenreRow[])
    .map((r) => (Array.isArray(r.genres) ? r.genres[0]?.name : r.genres?.name))
    .filter((n): n is string => !!n);
  const people = (members ?? []) as Member[];
  const items = (portfolio ?? []) as ArtistPortfolioItem[];
  const urls = await signedPortfolioUrls(supabase, items.map((p) => p.storage_path));
  const cover = items.map((p) => (p.media_type === "image" && p.storage_path ? urls[p.storage_path] : null)).find(Boolean);
  const st = STATUS[a.verification_status];
  const formats = a.performance_formats.length ? a.performance_formats : a.performance_format ? [a.performance_format] : [];

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      <PageHeader
        eyebrow="Your public profile"
        title="Profile"
        description="This is what venues see when they browse artists."
        actions={
          <Button asChild>
            <Link href="/artist/onboarding">
              <Pencil className="size-4" /> Edit profile
            </Link>
          </Button>
        }
      />

      <section className="overflow-hidden rounded-3xl border border-ink-100 bg-white shadow-[var(--shadow-card)]">
        <div className="relative h-40 bg-ink-900 sm:h-56">
          {cover ? (
            // eslint-disable-next-line @next/next/no-img-element -- short-lived signed URL
            <img src={cover} alt="" className="size-full object-cover" />
          ) : (
            <div className="size-full bg-gradient-to-br from-ink-900 via-violet-900 to-ink-900" aria-hidden />
          )}
        </div>
        <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-start sm:gap-5 sm:p-6">
          <IdentityTile name={a.act_name} className="-mt-12 size-20 shrink-0 rounded-2xl border-4 border-white text-2xl sm:-mt-14 sm:size-24" />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-2xl font-bold text-ink-900">{a.act_name}</h2>
              <StatusChip tone={st.tone}>{st.label}</StatusChip>
            </div>
            <p className="mt-1 flex flex-wrap items-center gap-x-3 text-sm text-ink-500">
              <span>{ACT[a.act_type]}</span>
              {a.base_location && (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="size-3.5" aria-hidden /> {a.base_location}
                </span>
              )}
            </p>
            {genres.length > 0 && (
              <div className="mt-3">
                <TagList items={genres} max={12} tone="violet" />
              </div>
            )}
          </div>
        </div>
        {a.verification_status === "rejected" && a.rejection_reason && (
          <p className="mx-5 mb-5 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800 sm:mx-6">
            <span className="font-semibold">Reviewer feedback: </span>
            {a.rejection_reason}
          </p>
        )}
      </section>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="flex flex-col gap-6 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>About</CardTitle>
            </CardHeader>
            <CardContent>
              {a.bio ? (
                <p className="whitespace-pre-line text-sm leading-relaxed text-ink-700">{a.bio}</p>
              ) : (
                <p className="text-sm text-ink-500">Add a short bio so venues know your sound.</p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Portfolio</CardTitle>
            </CardHeader>
            <CardContent>
              {items.length === 0 ? (
                <p className="text-sm text-ink-500">No photos, audio or video yet. Add some from Edit profile.</p>
              ) : (
                <ul className="grid gap-3 sm:grid-cols-2">
                  {items.map((p) => {
                    const src = p.storage_path ? urls[p.storage_path] : null;
                    if (p.media_type === "image" && src)
                      return (
                        <li key={p.id} className="overflow-hidden rounded-xl bg-ink-100">
                          {/* eslint-disable-next-line @next/next/no-img-element -- signed URL */}
                          <img src={src} alt={p.title ?? `${a.act_name} photo`} className="aspect-video w-full object-cover" loading="lazy" />
                        </li>
                      );
                    if (p.media_type === "audio" && src)
                      return (
                        <li key={p.id} className="rounded-xl bg-cream-100 p-3">
                          <p className="mb-2 text-sm font-medium text-ink-800">{p.title ?? "Audio sample"}</p>
                          <audio controls preload="none" src={src} className="w-full" />
                        </li>
                      );
                    if (p.media_type === "video" && src)
                      return (
                        <li key={p.id} className="overflow-hidden rounded-xl bg-ink-950">
                          <video controls preload="none" src={src} className="aspect-video w-full" />
                        </li>
                      );
                    if (p.external_url)
                      return (
                        <li key={p.id}>
                          <a
                            href={p.external_url}
                            target="_blank"
                            rel="noopener noreferrer nofollow"
                            className="flex items-center gap-3 rounded-xl border border-ink-100 p-3 text-sm transition-colors hover:border-violet-200 hover:bg-violet-50/40"
                          >
                            <ExternalLink className="size-4 text-violet-600" aria-hidden />
                            <span className="truncate">{p.title ?? p.external_url}</span>
                          </a>
                        </li>
                      );
                    return null;
                  })}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="flex flex-col gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Booking details</CardTitle>
            </CardHeader>
            <CardContent>
              <dl className="flex flex-col gap-3 text-sm">
                <Row label="Fee" value={formatBudget(a.minimum_fee, a.maximum_fee)} />
                <Row label="Set length" value={formatDuration(a.performance_duration_minutes) ?? "—"} />
                <Row label="Travel radius" value={a.travel_radius_km ? `${a.travel_radius_km} km` : "—"} />
                <Row label="Formats" value={formats.map((f) => PERFORMANCE_FORMAT_LABELS[f] ?? f).join(", ") || "—"} />
                <Row label="Brings" value={a.equipment_provided.join(", ") || "—"} />
                <Row label="Needs" value={a.equipment_required.join(", ") || "—"} />
              </dl>
            </CardContent>
          </Card>

          {people.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>{a.act_type === "solo" ? "Artist" : "Members"}</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="flex flex-col gap-2 text-sm">
                  {people.map((m) => (
                    <li key={m.id} className="flex items-center justify-between gap-2">
                      <span className="font-medium text-ink-900">{m.name}</span>
                      {m.role && <span className="text-ink-500">{m.role}</span>}
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="shrink-0 text-ink-500">{label}</dt>
      <dd className="text-right font-medium text-ink-900">{value}</dd>
    </div>
  );
}
