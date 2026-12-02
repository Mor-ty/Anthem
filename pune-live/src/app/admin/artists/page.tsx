import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Search, Users } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { EmptyState } from "@/features/dashboard/empty-state";
import { requireAdmin } from "@/lib/auth/admin";
import type { VerificationStatus } from "@/types/database";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Artists",
};

export const instant = false;

const PAGE_SIZE = 20;

const STATUS_OPTIONS: { value: string; label: string }[] = [
  { value: "all", label: "All statuses" },
  { value: "pending", label: "Pending" },
  { value: "verified", label: "Verified" },
  { value: "rejected", label: "Rejected" },
  { value: "suspended", label: "Suspended" },
  { value: "incomplete", label: "Incomplete onboarding" },
];

const STATUS_META: Record<
  VerificationStatus | "incomplete",
  { label: string; variant: "success" | "warning" | "outline" | "dark" | "secondary" }
> = {
  verified: { label: "Verified", variant: "success" },
  pending: { label: "Pending", variant: "warning" },
  rejected: { label: "Rejected", variant: "outline" },
  suspended: { label: "Suspended", variant: "dark" },
  incomplete: { label: "Incomplete", variant: "secondary" },
};

function formatFee(min: number | null, max: number | null) {
  if (min === null && max === null) return "—";
  const fmt = (n: number) => `₹${n.toLocaleString("en-IN")}`;
  if (min !== null && max !== null) return `${fmt(min)} – ${fmt(max)}`;
  if (min !== null) return `from ${fmt(min)}`;
  return `up to ${fmt(max!)}`;
}

export default async function AdminArtistsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await connection();
  const { supabase } = await requireAdmin();
  const params = await searchParams;

  const q = typeof params.q === "string" ? params.q.trim() : "";
  const status = typeof params.status === "string" ? params.status : "all";
  const genre = typeof params.genre === "string" ? params.genre : "";
  const location = typeof params.location === "string" ? params.location.trim() : "";
  const page = Math.max(1, Number(params.page) || 1);

  // -------------------------------------------------------------------------
  // Resolve search → candidate artist ids (act name or owner name).
  // -------------------------------------------------------------------------
  let searchArtistIds: string[] | null = null;
  let searchOwnerIds: string[] | null = null;

  if (q) {
    const [byAct, byOwner] = await Promise.all([
      supabase
        .from("artist_profiles")
        .select("id")
        .ilike("act_name", `%${q}%`)
        .limit(500),
      supabase
        .from("profiles")
        .select("id")
        .ilike("full_name", `%${q}%`)
        .limit(500),
    ]);
    searchArtistIds = (byAct.data ?? []).map((r) => r.id);
    searchOwnerIds = (byOwner.data ?? []).map((r) => r.id);
  }

  // -------------------------------------------------------------------------
  // Genre filter → artist ids.
  // -------------------------------------------------------------------------
  let genreArtistIds: string[] | null = null;
  if (genre) {
    const { data: genreRow } = await supabase
      .from("genres")
      .select("id")
      .ilike("name", genre)
      .maybeSingle();
    if (genreRow) {
      const { data: links } = await supabase
        .from("artist_genres")
        .select("artist_id")
        .eq("genre_id", genreRow.id)
        .limit(2000);
      genreArtistIds = (links ?? []).map((l) => l.artist_id);
      if (genreArtistIds.length === 0) genreArtistIds = ["00000000-0000-0000-0000-000000000000"];
    } else {
      genreArtistIds = ["00000000-0000-0000-0000-000000000000"];
    }
  }

  // -------------------------------------------------------------------------
  // Main query: completed artist profiles.
  // -------------------------------------------------------------------------
  let query = supabase
    .from("artist_profiles")
    .select(
      "id, owner_id, act_name, act_type, base_location, minimum_fee, maximum_fee, verification_status, created_at, submitted_at, profiles!artist_profiles_owner_id_fkey(full_name)"
    )
    .order("created_at", { ascending: false });

  if (status !== "all" && status !== "incomplete") {
    query = query.eq("verification_status", status as VerificationStatus);
  }
  if (location) query = query.ilike("base_location", `%${location}%`);
  if (searchArtistIds !== null || searchOwnerIds !== null) {
    const clauses: string[] = [];
    if (searchArtistIds?.length) clauses.push(`id.in.(${searchArtistIds.join(",")})`);
    if (searchOwnerIds?.length) clauses.push(`owner_id.in.(${searchOwnerIds.join(",")})`);
    if (clauses.length === 0) {
      query = query.eq("id", "00000000-0000-0000-0000-000000000000");
    } else {
      query = query.or(clauses.join(","));
    }
  }
  if (genreArtistIds !== null) {
    query = query.in("id", genreArtistIds);
  }

  const { data: artists, error } = await query.limit(1000);
  if (error) throw new Error(error.message);

  // Incomplete profiles: artist-role accounts with no artist_profiles row.
  let incompleteRows: {
    id: string;
    full_name: string | null;
    created_at: string;
  }[] = [];

  if (status === "all" || status === "incomplete") {
    const { data: artistAccounts } = await supabase
      .from("profiles")
      .select("id, full_name, created_at")
      .eq("role", "artist")
      .limit(2000);

    const withProfile = new Set((artists ?? []).map((a) => a.owner_id));
    // Also need owner_ids of ALL artist_profiles, not just filtered page —
    // fetch owner ids separately to compute incomplete correctly.
    const { data: allArtistProfiles } = await supabase
      .from("artist_profiles")
      .select("owner_id")
      .limit(5000);
    const completedOwnerIds = new Set((allArtistProfiles ?? []).map((a) => a.owner_id));

    incompleteRows = (artistAccounts ?? [])
      .filter((p) => !completedOwnerIds.has(p.id))
      .filter((p) => !q || (p.full_name ?? "").toLowerCase().includes(q.toLowerCase()))
      .map((p) => ({ id: p.id, full_name: p.full_name, created_at: p.created_at }));
    void withProfile;
  }

  // Genres for the visible artists (single query, no N+1).
  const artistIds = (artists ?? []).map((a) => a.id);
  const { data: genreLinks } = artistIds.length
    ? await supabase
        .from("artist_genres")
        .select("artist_id, genres(name)")
        .in("artist_id", artistIds)
    : { data: [] };
  const genresByArtist = new Map<string, string[]>();
  for (const link of genreLinks ?? []) {
    const genreEmbed = link.genres as { name: string }[] | { name: string } | null;
    const name = Array.isArray(genreEmbed) ? genreEmbed[0]?.name : genreEmbed?.name;
    if (!name) continue;
    const arr = genresByArtist.get(link.artist_id) ?? [];
    arr.push(name);
    genresByArtist.set(link.artist_id, arr);
  }

  // Merge completed + incomplete into one list, newest first.
  type Row = {
    key: string;
    href: string | null;
    actName: string;
    ownerName: string;
    genres: string[];
    location: string | null;
    fee: string;
    status: VerificationStatus | "incomplete";
    createdAt: string;
  };

  const rows: Row[] = [
    ...(artists ?? []).map((a) => {
      const ownerEmbed = a.profiles as
        | { full_name: string | null }[]
        | { full_name: string | null }
        | null;
      const owner = Array.isArray(ownerEmbed) ? ownerEmbed[0] : ownerEmbed;
      return {
        key: a.id,
        href: `/admin/artists/${a.id}`,
        actName: a.act_name,
        ownerName: owner?.full_name ?? "—",
        genres: genresByArtist.get(a.id) ?? [],
        location: a.base_location,
        fee: formatFee(a.minimum_fee, a.maximum_fee),
        status: a.verification_status,
        createdAt: a.created_at,
      };
    }),
    ...incompleteRows.map((p) => ({
      key: p.id,
      href: null,
      actName: "—",
      ownerName: p.full_name ?? "—",
      genres: [],
      location: null,
      fee: "—",
      status: "incomplete" as const,
      createdAt: p.created_at,
    })),
  ].sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const total = rows.length;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageRows = rows.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  // Distinct genres for the filter dropdown.
  const { data: allGenres } = await supabase
    .from("genres")
    .select("name")
    .order("name")
    .limit(100);

  function buildQuery(overrides: Record<string, string>) {
    const sp = new URLSearchParams();
    const merged = { q, status, genre, location, page: String(safePage), ...overrides };
    for (const [k, v] of Object.entries(merged)) {
      if (v && v !== "all") sp.set(k, v);
    }
    return `/admin/artists?${sp.toString()}`;
  }

  const filterBtn = (active: boolean) =>
    cn(
      "rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors",
      active
        ? "border-violet-600 bg-violet-600 text-cream-50"
        : "border-ink-200 text-ink-600 hover:border-violet-400 hover:text-violet-700"
    );

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="font-display text-2xl font-bold tracking-tight text-ink-900 sm:text-3xl">
          Artists
        </h1>
        <p className="text-sm text-ink-500">
          {total} {total === 1 ? "profile" : "profiles"} found
        </p>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="flex flex-col gap-4 p-4">
          <form action="/admin/artists" method="get" className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-400" />
              <Input
                name="q"
                defaultValue={q}
                placeholder="Search act name or artist name…"
                className="pl-9"
              />
            </div>
            <input type="hidden" name="status" value={status === "all" ? "" : status} />
            <input type="hidden" name="genre" value={genre} />
            <input type="hidden" name="location" value={location} />
            <Button type="submit" variant="outline">
              Search
            </Button>
          </form>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-wide text-ink-400">
              Status
            </span>
            {STATUS_OPTIONS.map((opt) => (
              <Link
                key={opt.value}
                href={buildQuery({ status: opt.value, page: "1" })}
                className={filterBtn(status === opt.value)}
              >
                {opt.label}
              </Link>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2 text-xs text-ink-500">
              Genre
              <select
                name="genre"
                form="genre-form"
                defaultValue={genre}
                className="rounded-lg border border-ink-200 bg-white px-2.5 py-1.5 text-xs text-ink-800"
              >
                <option value="">All genres</option>
                {(allGenres ?? []).map((g) => (
                  <option key={g.name} value={g.name}>
                    {g.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex items-center gap-2 text-xs text-ink-500">
              Location
              <Input
                name="location"
                form="genre-form"
                defaultValue={location}
                placeholder="e.g. Baner"
                className="h-8 w-36 text-xs"
              />
            </label>
            <Button type="submit" form="genre-form" variant="outline" size="sm">
              Apply
            </Button>
            <form id="genre-form" action="/admin/artists" method="get" className="hidden">
              <input type="hidden" name="q" value={q} />
              <input type="hidden" name="status" value={status === "all" ? "" : status} />
            </form>
          </div>
        </CardContent>
      </Card>

      {/* Table */}
      <Card>
        <CardContent className="p-0">
          {pageRows.length === 0 ? (
            <EmptyState
              icon={Users}
              title="No artists found"
              description="Try adjusting your search or filters."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-sm">
                <thead>
                  <tr className="border-b border-ink-100 text-left text-xs uppercase tracking-wide text-ink-400">
                    <th className="px-5 py-3 font-semibold">Artist</th>
                    <th className="px-5 py-3 font-semibold">Owner</th>
                    <th className="px-5 py-3 font-semibold">Genres</th>
                    <th className="px-5 py-3 font-semibold">Location</th>
                    <th className="px-5 py-3 font-semibold">Fee range</th>
                    <th className="px-5 py-3 font-semibold">Registered</th>
                    <th className="px-5 py-3 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink-50">
                  {pageRows.map((row) => {
                    const meta = STATUS_META[row.status];
                    const inner = (
                      <>
                        <td className="px-5 py-3.5">
                          <span className="font-semibold text-ink-900">
                            {row.actName}
                          </span>
                          {row.genres.length > 0 && (
                            <span className="ml-2 text-xs text-ink-400">
                              {row.genres.slice(0, 2).join(", ")}
                              {row.genres.length > 2 ? ` +${row.genres.length - 2}` : ""}
                            </span>
                          )}
                        </td>
                        <td className="px-5 py-3.5 text-ink-600">{row.ownerName}</td>
                        <td className="px-5 py-3.5">
                          <div className="flex max-w-40 flex-wrap gap-1">
                            {row.genres.slice(0, 3).map((g) => (
                              <Badge key={g} variant="violet-soft" className="text-[10px]">
                                {g}
                              </Badge>
                            ))}
                            {row.genres.length > 3 && (
                              <span className="text-xs text-ink-400">
                                +{row.genres.length - 3}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-5 py-3.5 text-ink-600">{row.location ?? "—"}</td>
                        <td className="px-5 py-3.5 text-ink-600">{row.fee}</td>
                        <td className="px-5 py-3.5 text-ink-500">
                          {new Date(row.createdAt).toLocaleDateString("en-IN", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })}
                        </td>
                        <td className="px-5 py-3.5">
                          <Badge variant={meta.variant}>{meta.label}</Badge>
                        </td>
                      </>
                    );
                    return (
                      <tr
                        key={row.key}
                        className={cn(row.href && "transition-colors hover:bg-cream-100/60")}
                      >
                        {row.href ? (
                          <Link href={row.href} className="contents">
                            {inner}
                          </Link>
                        ) : (
                          inner
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-xs text-ink-500">
            Page {safePage} of {totalPages}
          </p>
          <div className="flex gap-2">
            {safePage > 1 && (
              <Button asChild variant="outline" size="sm">
                <Link href={buildQuery({ page: String(safePage - 1) })}>Previous</Link>
              </Button>
            )}
            {safePage < totalPages && (
              <Button asChild variant="outline" size="sm">
                <Link href={buildQuery({ page: String(safePage + 1) })}>Next</Link>
              </Button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
