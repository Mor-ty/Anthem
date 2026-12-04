import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Equaliser } from "@/components/ui/equaliser";

export function FinalCta() {
  return (
    <section className="bg-cream-100 pb-16 sm:pb-24">
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
        <div className="relative overflow-hidden rounded-3xl bg-ink-950 px-6 py-12 text-cream-50 sm:px-12 sm:py-14">
          <div className="glow-violet pointer-events-none absolute inset-0" aria-hidden />
          <div className="relative flex flex-col items-start justify-between gap-8 md:flex-row md:items-center">
            <div className="max-w-lg">
              <h2 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
                The next great night starts with a message.
              </h2>
              <p className="mt-3 text-ink-300">
                Join as an artist to see open events, or register your venue to start inviting.
              </p>
              <div className="mt-7 flex flex-col gap-3 sm:flex-row">
                <Button size="lg" asChild>
                  <Link href="/artist/signup">Join as an artist</Link>
                </Button>
                <Button size="lg" variant="outline-light" asChild>
                  <Link href="/venue/signup">Register your venue</Link>
                </Button>
              </div>
            </div>
            <Equaliser className="hidden h-24 md:flex" />
          </div>
        </div>
      </div>
    </section>
  );
}
