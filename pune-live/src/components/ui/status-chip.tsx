import { cn } from "@/lib/utils";

export type StatusTone = "new" | "waiting" | "success" | "neutral" | "muted" | "danger";

const TONES: Record<StatusTone, { wrap: string; dot: string }> = {
  new: { wrap: "bg-violet-600 text-cream-50", dot: "text-cream-50" },
  waiting: { wrap: "bg-amber-50 text-amber-900 ring-1 ring-amber-200", dot: "text-amber-500" },
  success: { wrap: "bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200", dot: "text-emerald-500" },
  neutral: { wrap: "bg-cream-100 text-ink-700 ring-1 ring-cream-300", dot: "text-ink-400" },
  muted: { wrap: "bg-ink-100 text-ink-600", dot: "text-ink-400" },
  danger: { wrap: "bg-red-50 text-red-800 ring-1 ring-red-200", dot: "text-red-500" },
};

/**
 * Status pill with a leading dot. `live` adds a soft pulse for states that
 * need attention (a new invitation). Motion is disabled for reduced-motion.
 */
export function StatusChip({
  tone,
  children,
  live = false,
  className,
}: {
  tone: StatusTone;
  children: React.ReactNode;
  live?: boolean;
  className?: string;
}) {
  const t = TONES[tone];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold",
        t.wrap,
        className
      )}
    >
      <span className={cn("relative inline-block size-1.5 rounded-full bg-current", t.dot, live && "pl-ping")} aria-hidden />
      {children}
    </span>
  );
}
