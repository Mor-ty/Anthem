import Link from "next/link";
import { ArrowRight, MapPin, Music2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

const genres = [
  "Indie",
  "Classical",
  "Jazz",
  "Rock",
  "Sufi",
  "Folk",
  "EDM",
  "Acoustic",
  "Hip-Hop",
  "Blues",
];

// Honest pilot positioning — no invented traction numbers. Replace with real
// figures (sourced from the database) once the pilot has them.
const stats = [
  { value: "Verified", label: "Every artist reviewed" },
  { value: "Free", label: "For artists to join" },
  { value: "Gig Rescue", label: "Backup when acts cancel" },
];

export function Hero() {
  return (
    <section className="relative overflow-hidden bg-ink-950 text-cream-50">
      <div className="glow-violet pointer-events-none absolute inset-0" aria-hidden />
      <div className="texture-grain pointer-events-none absolute inset-0" aria-hidden />

      <div className="relative mx-auto flex w-full max-w-6xl flex-col items-center px-4 pb-16 pt-20 text-center sm:px-6 sm:pt-28">
        <Badge variant="dark" className="mb-6 border border-ink-600">
          <MapPin className="size-3" />
          Live music booking · Pune, India
        </Badge>

        <h1 className="max-w-3xl font-display text-4xl font-bold leading-[1.05] tracking-tight sm:text-6xl lg:text-7xl">
          Your next gig{" "}
          <span className="font-serif-accent font-normal italic text-violet-400">
            starts here.
          </span>
        </h1>

        <p className="mt-6 max-w-xl text-base leading-relaxed text-ink-300 sm:text-lg">
          Pune Live connects musicians, bands and venues across the city — so
          every stage finds its sound and every artist finds their crowd.
        </p>

        <div className="mt-9 flex w-full flex-col items-center justify-center gap-3 sm:w-auto sm:flex-row">
          <Button size="lg" asChild>
            <Link href="/artist/signup">
              Join as an artist
              <ArrowRight className="size-4" />
            </Link>
          </Button>
          <Button size="lg" variant="outline-light" asChild>
            <Link href="/venue/signup">I&apos;m a venue</Link>
          </Button>
        </div>

        <dl className="mt-16 grid w-full max-w-2xl grid-cols-3 gap-4 border-t border-ink-800 pt-8">
          {stats.map((stat) => (
            <div key={stat.label} className="flex flex-col items-center gap-1">
              <dt className="order-2 text-xs text-ink-400 sm:text-sm">{stat.label}</dt>
              <dd className="font-display text-lg font-bold text-cream-50 sm:text-2xl">
                {stat.value}
              </dd>
            </div>
          ))}
        </dl>
      </div>

      {/* Genre marquee */}
      <div className="relative border-y border-ink-800 bg-ink-900/60 py-4">
        <div className="flex overflow-hidden" aria-hidden>
          <div className="flex min-w-full shrink-0 animate-marquee items-center gap-8 pr-8">
            {[...genres, ...genres].map((genre, i) => (
              <span
                key={`${genre}-${i}`}
                className="flex items-center gap-8 font-display text-sm font-medium uppercase tracking-[0.2em] text-ink-400"
              >
                {genre}
                <Music2 className="size-3.5 text-violet-500" />
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
