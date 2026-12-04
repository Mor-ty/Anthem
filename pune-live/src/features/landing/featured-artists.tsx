import { Suspense } from "react";
import Link from "next/link";

import { IdentityTile } from "@/components/ui/identity-tile";
import { PERFORMANCE_FORMAT_LABELS } from "@/features/venue/constants";
import { createClient } from "@/lib/supabase/server";
import { signedPortfolioUrls } from "@/lib/storage";

interface FeaturedRow {
  id: string;
  act_name: string;
  act_type: "solo" | "duo" | "band";
  performance_formats: string[];
  artist_genres: Array<{ genres: { name: string } | { name: string }[] | null }>;
  artist_portfolio: Array<{ media_type: string; storage_path: string | null; sort_order: number }>;
}

const ACT = { solo: "Solo", duo: "Duo", band: "Band" } as const;

async function load() {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) return [];
  try {
    const supabase = await createClient();
    // Verified profiles are publicly readable by design (RLS). Only a name,
    // act type, genres, formats and a cover image are shown here.
    const { data, error } = await supabase
      .from("artist_profiles")
      .select(
        "id, act_name, act_type, performance_formats, artist_genres(genres(name)), artist_portfolio(media_type, storage_path, sort_order)"
      )
      .eq("verification_status", "verified")
      .order("verified_at", { ascending: false, nullsFirst: false })
      .limit(3);
    if (error || !data) return [];
    const rows = data as unknown as FeaturedRow[];
    const covers = rows.map(
      (r) =>
        [...r.artist_portfolio]
          .sort((a, b) => a.sort_order - b.sort_order)
          .find((p) => p.media_type === "image" && p.storage_path)?.storage_path ?? null
    );
    const urls = await signedPortfolioUrls(supabase, covers);
    return rows.map((r, i) => ({
      id: r.id,
      name: r.act_name,
      type: ACT[r.act_type],
      genres: r.artist_genres
        .map((g) => (Array.isArray(g.genres) ? g.genres[0]?.name : g.genres?.name))
        .filter((n): n is string => !!n)
        .slice(0, 3),
      formats: r.performance_formats.slice(0, 2).map((f) => PERFORMANCE_FORMAT_LABELS[f] ?? f),
      cover: covers[i] ? (urls[covers[i]!] ?? null) : null,
    }));
  } catch {
    return [];
  }
}

async function Artists() {
  const artists = await load();
  // No verified artists yet → render nothing. We never invent profiles.
  if (artists.length === 0) return null;

  return (
    <section id="artists" className="scroll-mt-20 bg-white py-16 sm:py-20">
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-violet-600">On Pune Live</p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-ink-900">Recently verified artists</h2>
          </div>
          <Link href="/venue/signup" className="text-sm font-semibold text-violet-700 hover:underline">
            Venues: sign in to view full profiles →
          </Link>
        </div>
        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {artists.map((a, i) => (
            <li
              key={a.id}
              className="pl-rise overflow-hidden rounded-2xl border border-ink-100 bg-white shadow-[var(--shadow-card)]"
              style={{ ["--i" as string]: i }}
            >
              <div className="relative h-36 bg-ink-900">
                {a.cover ? (
                  // eslint-disable-next-line @next/next/no-img-element -- short-lived signed URL
                  <img src={a.cover} alt="" className="size-full object-cover" loading="lazy" />
                ) : (
                  <div className="glow-violet texture-grain grid size-full place-items-center">
                    <IdentityTile name={a.name} className="size-16 text-xl" />
                  </div>
                )}
                <span className="absolute left-3 top-3 rounded-full bg-ink-950/70 px-2.5 py-0.5 text-[11px] font-semibold text-cream-50 backdrop-blur">
                  {a.type}
                </span>
              </div>
              <div className="p-5">
                <h3 className="font-display text-lg font-semibold text-ink-900">{a.name}</h3>
                <p className="mt-1 text-sm text-ink-500">{[...a.genres, ...a.formats].join(" · ") || "Live performer"}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function FeaturedArtists() {
  return (
    <Suspense fallback={null}>
      <Artists />
    </Suspense>
  );
}
