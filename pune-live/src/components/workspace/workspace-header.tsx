import * as React from "react";

import { cn } from "@/lib/utils";

/**
 * Page heading for workspace screens. Console uses a compact sans title;
 * Studio uses an editorial serif title (`editorial`).
 */
export function WorkspaceHeader({
  eyebrow,
  title,
  summary,
  actions,
  editorial = false,
}: {
  eyebrow?: string;
  title: string;
  summary?: React.ReactNode;
  actions?: React.ReactNode;
  editorial?: boolean;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        {eyebrow && <p className="t-eyebrow mb-1.5">{eyebrow}</p>}
        <h1
          className={cn(
            "text-fg",
            editorial
              ? "font-serif-accent text-[40px] leading-[1.05] tracking-tight sm:text-[46px]"
              : "text-[24px] font-semibold leading-tight tracking-[-0.02em]"
          )}
        >
          {title}
        </h1>
        {summary && <p className="mt-1.5 max-w-2xl text-sm text-fg-muted">{summary}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}
