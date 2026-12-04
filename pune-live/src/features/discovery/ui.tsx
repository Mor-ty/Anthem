import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { ChevronDown, SlidersHorizontal, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * Server-rendered building blocks for discovery pages. Filters are a plain
 * GET form so they work without JavaScript, are shareable via URL and are
 * re-validated on the server.
 */

export function FilterPanel({
  action,
  children,
  activeCount,
  clearHref,
  hidden,
}: {
  action: string;
  children: React.ReactNode;
  activeCount: number;
  clearHref: string;
  hidden?: Record<string, string | undefined>;
}) {
  return (
    <details
      className="group rounded-2xl border border-ink-100 bg-white shadow-[0_1px_2px_rgb(11_17_32/0.04)] [&_summary::-webkit-details-marker]:hidden"
      open
    >
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-3.5">
        <span className="flex items-center gap-2 text-sm font-semibold text-ink-800">
          <SlidersHorizontal className="size-4 text-violet-600" />
          Filters
          {activeCount > 0 && (
            <span className="rounded-full bg-violet-600 px-2 py-0.5 text-[11px] font-semibold text-cream-50">
              {activeCount}
            </span>
          )}
        </span>
        <ChevronDown className="size-4 text-ink-400 transition-transform group-open:rotate-180" />
      </summary>
      <form action={action} method="get" className="border-t border-ink-100 px-5 pb-5 pt-4">
        {hidden &&
          Object.entries(hidden).map(([k, v]) =>
            v ? <input key={k} type="hidden" name={k} value={v} /> : null
          )}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{children}</div>
        <div className="mt-5 flex flex-wrap items-center justify-end gap-2">
          {activeCount > 0 && (
            <Button asChild variant="ghost" size="sm">
              <Link href={clearHref}>
                <X className="size-3.5" /> Clear all
              </Link>
            </Button>
          )}
          <Button type="submit" size="sm">
            Apply filters
          </Button>
        </div>
      </form>
    </details>
  );
}

export function FilterField({
  label,
  htmlFor,
  children,
  className,
}: {
  label: string;
  htmlFor: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label htmlFor={htmlFor} className="text-xs font-medium text-ink-600">
        {label}
      </label>
      {children}
    </div>
  );
}

export function MetaItem({
  icon: Icon,
  children,
  className,
}: {
  icon: LucideIcon;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span className={cn("flex min-w-0 items-center gap-1.5 text-sm text-ink-600", className)}>
      <Icon className="size-3.5 shrink-0 text-ink-400" aria-hidden />
      <span className="truncate">{children}</span>
    </span>
  );
}

export function TagList({
  items,
  max = 4,
  tone = "neutral",
}: {
  items: string[];
  max?: number;
  tone?: "neutral" | "violet";
}) {
  if (items.length === 0) return null;
  const shown = items.slice(0, max);
  const rest = items.length - shown.length;
  return (
    <ul className="flex flex-wrap gap-1.5">
      {shown.map((t) => (
        <li
          key={t}
          className={cn(
            "rounded-full px-2.5 py-0.5 text-xs font-medium",
            tone === "violet"
              ? "bg-violet-50 text-violet-800 ring-1 ring-violet-200"
              : "bg-cream-100 text-ink-700 ring-1 ring-cream-300"
          )}
        >
          {t}
        </li>
      ))}
      {rest > 0 && (
        <li className="rounded-full px-2 py-0.5 text-xs font-medium text-ink-400">+{rest}</li>
      )}
    </ul>
  );
}

export function ResultsBar({
  shown,
  total,
  noun,
  sortSlot,
}: {
  shown: number;
  total: number;
  noun: [string, string];
  sortSlot?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <p className="text-sm text-ink-500" aria-live="polite">
        {total === 0
          ? `No ${noun[1]} found`
          : `Showing ${shown} of ${total} ${total === 1 ? noun[0] : noun[1]}`}
      </p>
      {sortSlot}
    </div>
  );
}

export function LoadMore({ href, remaining }: { href: string; remaining: number }) {
  if (remaining <= 0) return null;
  return (
    <div className="flex justify-center pt-2">
      <Button asChild variant="outline">
        <Link href={href} scroll={false}>
          Load more ({remaining} remaining)
        </Link>
      </Button>
    </div>
  );
}

export function SortLinks({
  options,
  current,
  hrefFor,
}: {
  options: Array<{ value: string; label: string }>;
  current: string;
  hrefFor: (value: string) => string;
}) {
  return (
    <nav aria-label="Sort" className="flex items-center gap-1 rounded-full bg-cream-100 p-1">
      {options.map((o) => (
        <Link
          key={o.value}
          href={hrefFor(o.value)}
          scroll={false}
          aria-current={o.value === current ? "true" : undefined}
          className={cn(
            "rounded-full px-3 py-1 text-xs font-medium transition-colors",
            o.value === current
              ? "bg-white text-ink-900 shadow-sm"
              : "text-ink-500 hover:text-ink-800"
          )}
        >
          {o.label}
        </Link>
      ))}
    </nav>
  );
}

export function DetailRow({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="grid gap-1 border-b border-ink-100 py-3 last:border-0 sm:grid-cols-[180px_1fr] sm:gap-4">
      <dt className="text-sm font-medium text-ink-500">{label}</dt>
      <dd className="text-sm text-ink-900">{children}</dd>
    </div>
  );
}
