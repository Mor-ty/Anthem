import { BadgeCheck, CalendarCheck, Search } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";

const steps = [
  {
    icon: Search,
    step: "01",
    title: "Build your profile",
    description:
      "Showcase your sound — genres, set lengths, past gigs and a performance video that does the talking.",
  },
  {
    icon: CalendarCheck,
    step: "02",
    title: "Get discovered & booked",
    description:
      "Venues across Pune find you, send booking requests and confirm dates — all in one place.",
  },
  {
    icon: BadgeCheck,
    step: "03",
    title: "Play the gig",
    description:
      "Show up, perform and get paid. And if plans change, Gig Rescue finds you a replacement act.",
  },
];

export function HowItWorks() {
  return (
    <section id="how-it-works" className="bg-cream-50 py-20 sm:py-28">
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
        <div className="max-w-2xl">
          <p className="text-sm font-semibold uppercase tracking-widest text-violet-700">
            How it works
          </p>
          <h2 className="mt-3 font-display text-3xl font-bold tracking-tight text-ink-900 sm:text-4xl">
            From first rehearsal to full house
          </h2>
          <p className="mt-4 text-ink-500">
            Three steps between you and your next performance — no cold calls,
            no chasing promoters.
          </p>
        </div>

        <div className="mt-12 grid gap-5 md:grid-cols-3">
          {steps.map((item) => (
            <Card key={item.step} className="relative overflow-hidden">
              <CardContent className="flex h-full flex-col gap-4 p-6 pt-8">
                <div className="flex items-center justify-between">
                  <span className="flex size-11 items-center justify-center rounded-xl bg-violet-50 text-violet-700">
                    <item.icon className="size-5" />
                  </span>
                  <span className="font-display text-sm font-bold text-ink-200">
                    {item.step}
                  </span>
                </div>
                <h3 className="font-display text-lg font-semibold text-ink-900">
                  {item.title}
                </h3>
                <p className="text-sm leading-relaxed text-ink-500">
                  {item.description}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}
