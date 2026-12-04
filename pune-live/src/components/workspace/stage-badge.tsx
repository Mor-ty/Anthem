import { cn } from "@/lib/utils";

export type Tone = "neutral" | "accent" | "ok" | "warn" | "bad" | "info";

const TONE: Record<Tone, string> = {
  neutral: "bg-sunken text-fg-muted ring-line",
  accent: "bg-accent-soft text-accent-fg ring-transparent",
  ok: "bg-ok-soft text-ok ring-transparent",
  warn: "bg-warn-soft text-warn ring-transparent",
  bad: "bg-bad-soft text-bad ring-transparent",
  info: "bg-info-soft text-info ring-transparent",
};

export const TONE_DOT: Record<Tone, string> = {
  neutral: "bg-fg-subtle",
  accent: "bg-accent",
  ok: "bg-ok",
  warn: "bg-warn",
  bad: "bg-bad",
  info: "bg-info",
};

/** Compact status label: square-ish, dot + text. Colour is never the only signal. */
export function StageBadge({
  tone,
  children,
  className,
}: {
  tone: Tone;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex h-[22px] shrink-0 whitespace-nowrap items-center gap-1.5 rounded-md px-2 text-[11.5px] font-medium ring-1 ring-inset",
        TONE[tone],
        className
      )}
    >
      <span className={cn("size-1.5 rounded-full", TONE_DOT[tone])} aria-hidden />
      {children}
    </span>
  );
}
