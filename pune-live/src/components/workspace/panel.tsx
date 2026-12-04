import * as React from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";

import { cn } from "@/lib/utils";

/**
 * The single container of the workspace. Hairline border, no nested cards:
 * anything inside a Panel is rows, lists or a table, never another card.
 */
export function Panel({ className, children, ...props }: React.ComponentProps<"section">) {
  return (
    <section
      className={cn("flex min-w-0 flex-col rounded-xl border border-line bg-panel shadow-panel", className)}
      {...props}
    >
      {children}
    </section>
  );
}

export function PanelHeader({
  title,
  count,
  description,
  href,
  hrefLabel = "View all",
  action,
}: {
  title: string;
  count?: number;
  description?: string;
  href?: string;
  hrefLabel?: string;
  action?: React.ReactNode;
}) {
  return (
    <header className="flex min-h-12 items-center gap-3 border-b border-line px-4 py-2.5">
      <div className="min-w-0">
        <h2 className="flex items-center gap-2 text-[13px] font-semibold text-fg">
          {title}
          {count !== undefined && (
            <span className="tabular rounded-md bg-sunken px-1.5 text-[11px] font-medium text-fg-muted ring-1 ring-line">
              {count}
            </span>
          )}
        </h2>
        {description && <p className="mt-0.5 truncate text-xs text-fg-subtle">{description}</p>}
      </div>
      <div className="ml-auto flex shrink-0 items-center gap-2">
        {action}
        {href && (
          <Link
            href={href}
            className="inline-flex items-center gap-0.5 rounded-md px-1.5 py-1 text-xs font-medium text-fg-muted transition-colors hover:bg-sunken hover:text-fg"
          >
            {hrefLabel} <ChevronRight className="size-3.5" aria-hidden />
          </Link>
        )}
      </div>
    </header>
  );
}

export function PanelEmpty({ children }: { children: React.ReactNode }) {
  return <p className="px-4 py-10 text-center text-sm text-fg-subtle">{children}</p>;
}
