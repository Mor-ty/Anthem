import type { Metadata } from "next";
import { connection } from "next/server";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  Banknote,
  CalendarX,
  Clock,
  Images,
  Link2,
  Music2,
  ShieldAlert,
  Users,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ReviewActions } from "@/features/admin/review-actions";
import { requireAdmin } from "@/lib/auth/admin";
import type {
  AdminAuditLog,
  ArtistAvailability,
  ArtistBlockedDate,
  ArtistMember,
  ArtistPortfolioItem,
  ArtistProfile,
  Profile,
  VerificationStatus,
} from "@/types/database";

export const metadata: Metadata = {
  title: "Artist review",
};

export const instant = false;

const STATUS_META: Record<
  VerificationStatus,
  { label: string; variant: "warning" | "success" | "outline" | "dark" }
> = {
  pending: { label: "Pending review", variant: "warning" },
  verified: { label: "Verified", variant: "success" },
  rejected: { label: "Rejected", variant: "outline" },
  suspended: { label: "Suspended", variant: "dark" },
};

function formatFee(min: number | null, max: number | null): string {
  const fmt = (n: number) => `₹${n.toLocaleString("en-IN")}`;
  if (min === null && max === null) return "—";
  if (min !== null && max !== null) return `${fmt(min)} – ${fmt(max)}`;
  if (min !== null) return `${fmt(min)}+`;
  return `up to ${fmt(max!)}`;
}

function formatDateTime(iso: string | null): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function Section({
  title,
  icon: Icon,
  children,
}: {
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-ink-100 bg-white">
      <div className="flex items-center gap-2 border-b border-ink-100 px-5 py-3">
        <Icon className="size-4 text-violet-600" />
        <h2 className="font-display text-sm font-semibold text-ink-900">
          {title}
        </h2>
      </div>
      <div className="p-5">{children}</div>
    </section>
  );
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 py-2">
      <dt className="text-sm text-ink-500">{label}</dt>
      <dd className="text-right text-sm font-medium text-ink-900">{value}</dd>
    </div>
  );
}

export default async function AdminArtistDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();
  const { id } = await params;
  const { supabase } = await requireAdmin();

  const { data: artist, error } = await supabase
    .from("artist_profiles")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (!artist) notFound();

  const a = artist as ArtistProfile;

  const [ownerRes, genresRes, membersRes, portfolioRes, availabilityRes, blockedRes, auditRes] =
    await Promise.all([
      supabase.from("profiles").select("*").eq("id", a.owner_id).maybeSingle(),
      supabase
        .from("artist_genres")
        .select("genres(name)")
        .eq("artist_id", a.id),
      supabase
        .from("artist_members")
        .select("*")
        .eq("artist_id", a.id)
        .order("sort_order"),
      supabase
        .from("artist_portfolio")
        .select("*")
        .eq("artist_id", a.id)
        .order("sort_order"),
      supabase
        .from("artist_availability")
        .select("*")
        .eq("artist_id", a.id)
        .order("available_date")
        .limit(30),
      supabase
        .from("artist_blocked_dates")
        .select("id, start_date, end_date")
        .eq("artist_id", a.id)
        .order("start_date")
        .limit(60),
      supabase
        .from("admin_audit_logs")
        .select("*")
        .eq("artist_id", a.id)
        .order("created_at", { ascending: false })
        .limit(20),
    ]);

  const owner = ownerRes.data as Profile | null;
  const genres = (genresRes.data ?? [])
    .map((g) => {
      const embed = g.genres as { name: string }[] | { name: string } | null;
      return Array.isArray(embed) ? embed[0]?.name : embed?.name;
    })
    .filter((n): n is string => Boolean(n));
  const members = (membersRes.data ?? []) as ArtistMember[];
  const portfolio = (portfolioRes.data ?? []) as ArtistPortfolioItem[];
  const availability = (availabilityRes.data ?? []) as ArtistAvailability[];
  const blockedDates = (blockedRes.data ?? []) as Pick<
    ArtistBlockedDate,
    "id" | "start_date" | "end_date"
  >[];
  const auditLogs = (auditRes.data ?? []) as AdminAuditLog[];

  const status = STATUS_META[a.verification_status];

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      <div>
        <Button asChild variant="ghost" size="sm" className="mb-3 -ml-2">
          <Link href="/admin/artists">
            <ArrowLeft className="size-4" /> Back to artists
          </Link>
        </Button>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="font-display text-2xl font-bold tracking-tight text-ink-900 sm:text-3xl">
                {a.act_name}
              </h1>
              <Badge variant={status.variant}>{status.label}</Badge>
            </div>
            <p className="mt-1 text-sm text-ink-500">
              {owner?.full_name ?? "Unknown owner"}
              {owner?.phone ? ` · ${owner.phone}` : ""}
              {a.base_location ? ` · ${a.base_location}` : ""}
            </p>
          </div>
          <ReviewActions artistId={a.id} status={a.verification_status} />
        </div>
      </div>

      {a.verification_status === "rejected" && a.rejection_reason && (
        <div className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3">
          <ShieldAlert className="mt-0.5 size-5 shrink-0 text-red-600" />
          <div>
            <p className="text-sm font-semibold text-red-800">Rejection reason</p>
            <p className="text-sm text-red-700">{a.rejection_reason}</p>
          </div>
        </div>
      )}

      {a.verification_status === "suspended" && (
        <div className="flex items-start gap-3 rounded-2xl border border-ink-200 bg-ink-50 px-4 py-3">
          <ShieldAlert className="mt-0.5 size-5 shrink-0 text-ink-600" />
          <div>
            <p className="text-sm font-semibold text-ink-800">Suspended</p>
            <p className="text-sm text-ink-600">
              Suspended {formatDateTime(a.suspended_at)}. Not publicly discoverable.
            </p>
          </div>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <Section title="Profile" icon={Music2}>
          <dl className="divide-y divide-ink-50">
            <Row label="Act type" value={a.act_type} />
            <Row
              label="Performance formats"
              value={
                a.performance_formats.length
                  ? a.performance_formats.join(", ")
                  : (a.performance_format ?? "—")
              }
            />
            <Row label="Set length" value={a.performance_duration_minutes ? `${a.performance_duration_minutes} min` : "—"} />
            <Row label="Travel radius" value={a.travel_radius_km !== null ? `${a.travel_radius_km} km` : "—"} />
            {(a.base_latitude !== null || a.base_longitude !== null) && (
              <Row
                label="Coordinates"
                value={`${a.base_latitude}, ${a.base_longitude}`}
              />
            )}
            <Row label="Submitted" value={formatDateTime(a.submitted_at)} />
            <Row label="Verified" value={formatDateTime(a.verified_at)} />
          </dl>
          {a.bio && (
            <p className="mt-3 rounded-xl bg-cream-100/60 p-3 text-sm text-ink-700">
              {a.bio}
            </p>
          )}
        </Section>

        <Section title="Genres" icon={Music2}>
          {genres.length === 0 ? (
            <p className="text-sm text-ink-400">No genres selected.</p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {genres.map((g) => (
                <Badge key={g} variant="violet-soft">{g}</Badge>
              ))}
            </div>
          )}
        </Section>

        <Section title="Pricing" icon={Banknote}>
          <dl className="divide-y divide-ink-50">
            <Row label="Fee range" value={formatFee(a.minimum_fee, a.maximum_fee)} />
          </dl>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <div>
              <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-ink-400">
                Equipment provided
              </p>
              {a.equipment_provided.length ? (
                <div className="flex flex-wrap gap-1">
                  {a.equipment_provided.map((e) => (
                    <Badge key={e} variant="outline">{e}</Badge>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-ink-400">None listed</p>
              )}
            </div>
            <div>
              <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-ink-400">
                Equipment required
              </p>
              {a.equipment_required.length ? (
                <div className="flex flex-wrap gap-1">
                  {a.equipment_required.map((e) => (
                    <Badge key={e} variant="outline">{e}</Badge>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-ink-400">None listed</p>
              )}
            </div>
          </div>
        </Section>

        <Section title="Members" icon={Users}>
          {members.length === 0 ? (
            <p className="text-sm text-ink-400">No members listed.</p>
          ) : (
            <ul className="divide-y divide-ink-50">
              {members.map((m) => (
                <li key={m.id} className="py-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-ink-900">{m.name}</span>
                    <span className="text-xs text-ink-500">{m.role ?? "—"}</span>
                  </div>
                  {(m.instagram_url || m.youtube_url || m.profile_url) && (
                    <div className="mt-1 flex flex-wrap gap-2">
                      {m.instagram_url && (
                        <a href={m.instagram_url} target="_blank" rel="noreferrer" className="text-xs text-violet-600 hover:underline">
                          Instagram
                        </a>
                      )}
                      {m.youtube_url && (
                        <a href={m.youtube_url} target="_blank" rel="noreferrer" className="text-xs text-violet-600 hover:underline">
                          YouTube
                        </a>
                      )}
                      {m.profile_url && (
                        <a href={m.profile_url} target="_blank" rel="noreferrer" className="text-xs text-violet-600 hover:underline">
                          Profile
                        </a>
                      )}
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Section>

        <Section title="Portfolio" icon={Images}>
          {portfolio.length === 0 ? (
            <p className="text-sm text-ink-400">No portfolio items.</p>
          ) : (
            <ul className="space-y-2">
              {portfolio.map((item) => (
                <li
                  key={item.id}
                  className="flex items-center gap-3 rounded-xl border border-ink-100 px-3 py-2"
                >
                  <Badge variant="violet-soft" className="text-[10px] uppercase">
                    {item.media_type}
                  </Badge>
                  <span className="min-w-0 flex-1 truncate text-sm text-ink-700">
                    {item.title ?? item.external_url ?? item.storage_path}
                  </span>
                  {item.external_url && (
                    <a
                      href={item.external_url}
                      target="_blank"
                      rel="noreferrer"
                      className="text-ink-400 hover:text-violet-600"
                      aria-label="Open media link"
                    >
                      <Link2 className="size-4" />
                    </a>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Section>

        <Section title="Blocked dates" icon={CalendarX}>
          {blockedDates.length === 0 ? (
            <p className="text-sm text-ink-400">
              No blocked dates — artist is open on all dates.
            </p>
          ) : (
            <ul className="divide-y divide-ink-50">
              {blockedDates.slice(0, 15).map((b) => (
                <li key={b.id} className="flex items-center justify-between py-2">
                  <span className="text-sm text-ink-900">
                    {b.start_date === b.end_date
                      ? b.start_date
                      : `${b.start_date} → ${b.end_date}`}
                  </span>
                </li>
              ))}
              {blockedDates.length > 15 && (
                <li className="py-2 text-xs text-ink-400">
                  +{blockedDates.length - 15} more ranges
                </li>
              )}
            </ul>
          )}
        </Section>

        <Section title="Availability" icon={Clock}>
          {availability.length === 0 ? (
            <p className="text-sm text-ink-400">No availability slots.</p>
          ) : (
            <ul className="divide-y divide-ink-50">
              {availability.slice(0, 10).map((slot) => (
                <li key={slot.id} className="flex items-center justify-between py-2">
                  <span className="text-sm text-ink-900">
                    {new Date(`${slot.available_date}T00:00:00`).toLocaleDateString("en-IN", {
                      weekday: "short",
                      day: "numeric",
                      month: "short",
                    })}
                  </span>
                  <span className="text-xs text-ink-500">
                    {slot.start_time.slice(0, 5)} – {slot.end_time.slice(0, 5)} · {slot.status}
                  </span>
                </li>
              ))}
              {availability.length > 10 && (
                <li className="py-2 text-xs text-ink-400">
                  +{availability.length - 10} more slots
                </li>
              )}
            </ul>
          )}
        </Section>
      </div>

      <Section title="Review history" icon={ShieldAlert}>
        {auditLogs.length === 0 ? (
          <p className="text-sm text-ink-400">No admin actions recorded yet.</p>
        ) : (
          <ul className="divide-y divide-ink-50">
            {auditLogs.map((log) => (
              <li key={log.id} className="flex items-start justify-between gap-4 py-2.5">
                <div>
                  <p className="text-sm font-medium capitalize text-ink-900">
                    {log.action}
                    {log.reason ? ` — ${log.reason}` : ""}
                  </p>
                  <p className="text-xs text-ink-400">
                    Admin {log.admin_id.slice(0, 8)}…
                  </p>
                </div>
                <span className="shrink-0 text-xs text-ink-500">
                  {formatDateTime(log.created_at)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Section>
    </div>
  );
}
