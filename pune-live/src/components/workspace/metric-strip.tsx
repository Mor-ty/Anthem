import Link from "next/link";

import { cn } from "@/lib/utils";
import { TONE_DOT, type Tone } from "@/components/workspace/stage-badge";

export interface Metric {
  label: string;
  value: number | string;
  /** One short line of context: what changed or what to do. */
  hint?: string;
  hintTone?: Tone;
  href?: string;
}

const HINT: Record<Tone, string> = {
  neutral: "text-fg-subtle",
  accent: "text-accent-fg",
  ok: "text-ok",
  warn: "text-warn",
  bad: "text-bad",
  info: "text-info",
};

/**
 * One panel, several numbers separated by hairlines — reads as a single
 * instrument rather than a row of floating cards.
 */
export function MetricStrip({ metrics }: { metrics: Metric[] }) {
  const cols =
    metrics.length >= 5 ? "lg:grid-cols-5" : metrics.length === 4 ? "lg:grid-cols-4" : "lg:grid-cols-3";
  return (
    <div className="overflow-hidden rounded-xl border border-line bg-line shadow-panel">
      <dl className={cn("grid grid-cols-2 gap-px max-lg:[&>*:last-child:nth-child(odd)]:col-span-2", cols)}>
        {metrics.map((m) => {
          const body = (
            <>
              <dt className="t-eyebrow">{m.label}</dt>
              <dd className="tabular mt-2 text-[28px] font-semibold leading-none tracking-tight text-fg">
                {m.value}
              </dd>
              {m.hint && (
                <dd className={cn("mt-2 flex items-center gap-1.5 text-xs", HINT[m.hintTone ?? "neutral"])}>
                  {m.hintTone && m.hintTone !== "neutral" && (
                    <span className={cn("size-1.5 rounded-full", TONE_DOT[m.hintTone])} aria-hidden />
                  )}
                  <span className="truncate">{m.hint}</span>
                </dd>
              )}
            </>
          );
          return m.href ? (
            <Link key={m.label} href={m.href} className="block bg-panel p-4 transition-colors hover:bg-sunken lg:p-5">
              {body}
            </Link>
          ) : (
            <div key={m.label} className="bg-panel p-4 lg:p-5">
              {body}
            </div>
          );
        })}
      </dl>
    </div>
  );
}
