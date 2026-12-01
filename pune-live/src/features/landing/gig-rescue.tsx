import { LifeBuoy, SearchCheck, Send } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";

const points = [
  {
    icon: LifeBuoy,
    title: "When plans change",
    description:
      "A confirmed artist cancels? Pune Live flags the gap instantly instead of leaving your venue empty.",
  },
  {
    icon: SearchCheck,
    title: "Matched replacements",
    description:
      "We surface available artists with a similar sound, budget and draw — ready to step in.",
  },
  {
    icon: Send,
    title: "One tap to rebook",
    description:
      "Review candidates, send a rescue request and confirm a replacement without starting over.",
  },
];

export function GigRescue() {
  return (
    <section id="gig-rescue" className="relative scroll-mt-20 overflow-hidden bg-ink-950 py-20 text-cream-50 sm:py-28">
      <div className="glow-violet pointer-events-none absolute inset-0" aria-hidden />
      <div className="texture-grain pointer-events-none absolute inset-0" aria-hidden />
      <div className="relative mx-auto w-full max-w-6xl px-4 sm:px-6">
        <div className="max-w-2xl">
          <p className="text-sm font-semibold uppercase tracking-widest text-violet-400">
            Gig Rescue
          </p>
          <h2 className="mt-3 font-display text-3xl font-bold tracking-tight sm:text-4xl">
            Cancellations happen.{" "}
            <span className="font-serif-accent font-normal italic text-violet-300">
              Empty stages don&apos;t.
            </span>
          </h2>
          <p className="mt-4 text-ink-300">
            Our signature feature: when a confirmed performance falls through,
            Pune Live helps venues find a great replacement — fast.
          </p>
        </div>

        <div className="mt-12 grid gap-5 md:grid-cols-3">
          {points.map((point) => (
            <Card
              key={point.title}
              className="border-ink-700 bg-ink-900/80 text-cream-50"
            >
              <CardContent className="flex h-full flex-col gap-3 p-6">
                <span className="flex size-11 items-center justify-center rounded-xl bg-violet-600/20 text-violet-300">
                  <point.icon className="size-5" />
                </span>
                <h3 className="font-display text-base font-semibold">{point.title}</h3>
                <p className="text-sm leading-relaxed text-ink-300">
                  {point.description}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}
