import Link from "next/link";
import { ArrowRight, CalendarDays, MapPin, Music2, Store } from "lucide-react";

import { Equaliser } from "@/components/ui/equaliser";
import { Button } from "@/components/ui/button";

export function Hero() {
  return (
    <section className="relative overflow-hidden bg-ink-950 text-cream-50">
      <div className="glow-violet pointer-events-none absolute inset-0" aria-hidden />
      <div className="texture-grain pointer-events-none absolute inset-0" aria-hidden />

      <div className="relative mx-auto grid w-full max-w-6xl items-center gap-12 px-4 pb-16 pt-14 sm:px-6 sm:pt-20 lg:grid-cols-[1.05fr_1fr] lg:gap-8 lg:pb-24 lg:pt-24">
        <div className="pl-rise">
          <p className="inline-flex items-center gap-2 rounded-full border border-ink-600 bg-ink-800/60 px-3 py-1 text-xs font-medium text-ink-200">
            <MapPin className="size-3.5 text-violet-400" aria-hidden />
            Live music · Pune, India
          </p>
          <h1 className="mt-6 font-display text-4xl font-bold leading-[1.04] tracking-tight sm:text-5xl lg:text-[3.6rem]">
            Discover artists. Find gigs.{" "}
            <span className="font-serif-accent font-normal italic text-violet-400">
              Bring live music to life.
            </span>
          </h1>
          <p className="mt-6 max-w-xl text-base leading-relaxed text-ink-300 sm:text-lg">
            Pune Live connects verified musicians with cafes, restaurants and
            venues. Venues post an event and invite artists; artists see real
            opportunities and reply in one tap.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Button size="lg" asChild>
              <Link href="/artist/signup">
                Find gigs <ArrowRight className="size-4" />
              </Link>
            </Button>
            <Button size="lg" variant="outline-light" asChild>
              <Link href="/venue/signup">Register your venue</Link>
            </Button>
          </div>
          <p className="mt-5 text-sm text-ink-400">
            Free for artists · Every artist is reviewed before they&apos;re listed
          </p>
        </div>

        {/* Composition: the invitation loop between a venue and an artist. */}
        <div className="pl-rise relative mx-auto w-full max-w-md lg:max-w-none" style={{ ["--i" as string]: 2 }}>
          <div className="relative aspect-[5/4] w-full">
            <div className="absolute inset-0 grid place-items-center" aria-hidden>
              <div className="relative grid aspect-square h-full place-items-center">
                <div className="absolute size-full rounded-full border border-ink-700/70" />
                <div className="absolute size-[72%] rounded-full border border-ink-700/60" />
                <div className="absolute size-[46%] rounded-full border border-violet-500/30 bg-violet-600/10" />
                <Equaliser className="absolute h-[16%]" bars={9} />
              </div>
            </div>

            <div className="absolute left-0 top-[6%] w-[56%] rounded-2xl border border-ink-600 bg-ink-800/90 p-3.5 shadow-[var(--shadow-pop)] backdrop-blur sm:p-4">
              <p className="flex items-center gap-2 text-xs font-semibold text-violet-300">
                <Store className="size-3.5" aria-hidden /> Venue posts an event
              </p>
              <ul className="mt-2.5 space-y-1.5 text-[11px] text-ink-300 sm:text-xs">
                {["Date & time", "Genre & format", "Budget range"].map((f) => (
                  <li key={f} className="flex items-center gap-2">
                    <CalendarDays className="size-3 text-ink-500" aria-hidden />
                    {f}
                    <span className="ml-auto h-1.5 w-10 rounded-full bg-ink-600" />
                  </li>
                ))}
              </ul>
            </div>

            <div className="absolute bottom-[4%] right-0 w-[56%] rounded-2xl border border-violet-400/40 bg-violet-600 p-3.5 shadow-[var(--shadow-lift)] sm:p-4">
              <p className="flex items-center gap-2 text-xs font-semibold text-cream-50">
                <Music2 className="size-3.5" aria-hidden /> Artist gets the invitation
              </p>
              <div className="mt-3 flex gap-2">
                <span className="flex-1 rounded-full bg-cream-50 py-1.5 text-center text-[11px] font-semibold text-violet-800 sm:text-xs">
                  Accept
                </span>
                <span className="flex-1 rounded-full border border-violet-300/60 py-1.5 text-center text-[11px] font-medium text-violet-100 sm:text-xs">
                  Decline
                </span>
              </div>
            </div>

          </div>
          <p className="mt-3 text-center text-xs text-ink-500">Illustration of the invitation flow</p>
        </div>
      </div>
    </section>
  );
}
