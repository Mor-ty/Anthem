import Link from "next/link";
import type { LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

/**
 * Single compact metric. Used on every overview so numbers look and behave
 * the same: icon, value, label, optional link and an "attention" emphasis.
 */
export function StatTile({
  icon: Icon,
  label,
  value,
  href,
  emphasis = false,
}: {
  icon: LucideIcon;
  label: string;
  value: number | string;
  href?: string;
  emphasis?: boolean;
}) {
  const body = (
    <div
      className={cn(
        "flex h-full items-center gap-3.5 rounded-2xl border p-4 transition-all duration-200",
        emphasis
          ? "border-violet-300 bg-violet-600 text-cream-50 shadow-[var(--shadow-lift)]"
          : "border-ink-100 bg-white shadow-[var(--shadow-card)]",
        href && !emphasis && "hover:-translate-y-0.5 hover:border-violet-200"
      )}
    >
      <span
        className={cn(
          "flex size-10 shrink-0 items-center justify-center rounded-xl",
          emphasis ? "bg-cream-50/15 text-cream-50" : "bg-violet-50 text-violet-600"
        )}
      >
        <Icon className="size-5" aria-hidden />
      </span>
      <div className="min-w-0">
        <p className={cn("font-display text-2xl font-bold leading-none", emphasis ? "text-cream-50" : "text-ink-900")}>
          {value}
        </p>
        <p className={cn("mt-1 truncate text-xs", emphasis ? "text-violet-100" : "text-ink-500")}>{label}</p>
      </div>
    </div>
  );
  return href ? (
    <Link href={href} className="block rounded-2xl">
      {body}
    </Link>
  ) : (
    body
  );
}
