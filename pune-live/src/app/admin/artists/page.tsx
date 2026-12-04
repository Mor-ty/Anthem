import type { Metadata } from "next";
import { connection } from "next/server";
import Link from "next/link";
import { ChevronRight, SearchX } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { requireAdmin } from "@/lib/auth/admin";
import type { VerificationStatus } from "@/types/database";

export const metadata: Metadata = {
  title: "Artists",
};

export const instant = false;

const STATUS_LABEL: Record<VerificationStatus, string> = {
  pending: "Pending",
  verified: "Verified",
  rejected: "Rejected",
  suspended: "Suspended",
};

const STATUS_BADGE: Record<
  VerificationStatus,
  "warning" | "success" | "outline" | "dark"
> = {
  pending: "warning",
  verified: "success",
  rejected: "outline",
  suspended: "dark",
};

const FILTERS: { value: string; label: string }[] = [
  { value: "all", label: "All" },
  { value: "pending", label: "Pending" },
  { value: "verified", label: "Verified" },
  { value: "rejected", label: "Rejected" },
  { value: "suspended", label: "Suspended" },
];

interface ArtistRow {
  id: string;
  act_name: string;
  act_type: string;
  base_location: string | null;
  verification_status: VerificationStatus;
  submitted_at: string | null;
  created_at: string;
}

export default async function AdminArtistsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; q?: string }>;
}) {
  await connection();
  const { status = "all", q = "" } = await searchParams;
  const { supabase } = await requireAdmin();

  let query = supabase
    .from("artist_profiles")
    .select(
      "id, act_name, act_type, base_location, verification_status, submitted_at, created_at"
    )
    .order("submitted_at", { ascending: false, nullsFirst: false })
    .limit(100);

  if (status !== "all") {
    query = query.eq("verification_status", status);
  }
  if (q.trim()) {
    query = query.ilike("act_name", `%${q.trim()}%`);
  }

  const { data } = await query;
  const artists = (data ?? []) as ArtistRow[];

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-ink-900 sm:text-3xl">
          Artists
        </h1>
        <p className="mt-1 text-sm text-ink-500">
          Review and verify artist profiles.
        </p>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {FILTERS.map((f) => {
            const params = new URLSearchParams();
            if (f.value !== "all") params.set("status", f.value);
            if (q.trim()) params.set("q", q.trim());
            const href = `/admin/artists${params.size ? `?${params}` : ""}`;
            const active = status === f.value;
            return (
              <Link
                key={f.value}
                href={href}
                className={
                  active
                    ? "rounded-full bg-violet-600 px-3.5 py-1.5 text-xs font-medium text-cream-50"
                    : "rounded-full border border-ink-200 px-3.5 py-1.5 text-xs font-medium text-ink-600 hover:border-ink-400 hover:text-ink-900"
                }
              >
                {f.label}
              </Link>
            );
          })}
        </div>
        <form action="/admin/artists" method="get" className="w-full sm:w-64">
          {status !== "all" && <input type="hidden" name="status" value={status} />}
          <Input
            type="search"
            name="q"
            defaultValue={q}
            placeholder="Search act name…"
            aria-label="Search artists"
          />
        </form>
      </div>

      {artists.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-ink-200 bg-white px-6 py-16 text-center">
          <SearchX className="size-8 text-ink-300" />
          <p className="text-sm text-ink-500">No artists match this filter.</p>
        </div>
      ) : (
        <ul className="divide-y divide-ink-100 overflow-hidden rounded-2xl border border-ink-100 bg-white">
          {artists.map((a) => (
            <li key={a.id}>
              <Link
                href={`/admin/artists/${a.id}`}
                className="flex items-center gap-4 px-5 py-4 transition-colors hover:bg-cream-100/60"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate text-sm font-semibold text-ink-900">
                      {a.act_name}
                    </p>
                    <Badge variant={STATUS_BADGE[a.verification_status]}>
                      {STATUS_LABEL[a.verification_status]}
                    </Badge>
                  </div>
                  <p className="mt-0.5 text-xs text-ink-500">
                    {a.act_type}
                    {a.base_location ? ` · ${a.base_location}` : ""}
                    {a.submitted_at
                      ? ` · submitted ${new Date(a.submitted_at).toLocaleDateString("en-IN")}`
                      : ""}
                  </p>
                </div>
                <ChevronRight className="size-4 shrink-0 text-ink-300" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
