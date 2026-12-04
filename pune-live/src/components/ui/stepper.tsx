import { Check } from "lucide-react";

import { cn } from "@/lib/utils";

/**
 * Progress indicator for multi-step flows. Completed steps can be clicked to
 * go back. On small screens the labels collapse into a single
 * "Step 2 of 4 · Music" line so nothing gets cramped.
 */
export function Stepper({
  steps,
  current,
  onSelect,
  label = "Progress",
}: {
  steps: readonly string[];
  current: number;
  onSelect?: (index: number) => void;
  label?: string;
}) {
  return (
    <div className="flex flex-col gap-3">
      <ol className="flex items-center gap-1.5 sm:gap-2" aria-label={label}>
        {steps.map((s, i) => {
          const done = i < current;
          const active = i === current;
          const clickable = done && !!onSelect;
          const dot = (
            <span
              className={cn(
                "flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-bold transition-colors",
                done && "bg-violet-600 text-cream-50",
                active && "bg-ink-900 text-cream-50 ring-2 ring-violet-500/40",
                !done && !active && "bg-cream-200 text-ink-400"
              )}
            >
              {done ? <Check className="size-3.5" aria-hidden /> : i + 1}
            </span>
          );
          return (
            <li key={s} className="flex flex-1 items-center gap-1.5 sm:gap-2 last:flex-none" aria-current={active ? "step" : undefined}>
              {clickable ? (
                <button
                  type="button"
                  onClick={() => onSelect(i)}
                  className="flex items-center gap-2 rounded-full"
                  aria-label={`Go back to ${s}`}
                >
                  {dot}
                  <span className="hidden text-xs font-medium text-ink-600 sm:block">{s}</span>
                </button>
              ) : (
                <span className="flex items-center gap-2">
                  {dot}
                  <span className={cn("hidden text-xs font-medium sm:block", active ? "text-ink-900" : "text-ink-400")}>
                    {s}
                  </span>
                </span>
              )}
              {i < steps.length - 1 && (
                <span className={cn("h-px flex-1", done ? "bg-violet-600" : "bg-ink-200")} aria-hidden />
              )}
            </li>
          );
        })}
      </ol>
      <p className="text-sm font-medium text-ink-700 sm:hidden">
        Step {current + 1} of {steps.length} · <span className="text-violet-700">{steps[current]}</span>
      </p>
    </div>
  );
}
