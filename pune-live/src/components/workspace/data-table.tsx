import * as React from "react";

import { cn } from "@/lib/utils";

/** Table primitives. Semantic <table>, scrolls horizontally on small screens. */
export function DataTable({ className, children, ...props }: React.ComponentProps<"table">) {
  return (
    <div className="w-full overflow-x-auto">
      <table className={cn("w-full min-w-[640px] border-collapse text-left text-[13px]", className)} {...props}>
        {children}
      </table>
    </div>
  );
}

export function Th({ className, align, ...props }: React.ComponentProps<"th"> & { align?: "right" }) {
  return (
    <th
      scope="col"
      className={cn(
        "t-eyebrow h-9 border-b border-line bg-sunken px-4 font-semibold whitespace-nowrap",
        align === "right" && "text-right",
        className
      )}
      {...props}
    />
  );
}

export function Tr({ className, ...props }: React.ComponentProps<"tr">) {
  return <tr className={cn("group border-b border-line last:border-b-0 hover:bg-sunken/70", className)} {...props} />;
}

export function Td({ className, align, ...props }: React.ComponentProps<"td"> & { align?: "right" }) {
  return (
    <td
      className={cn("h-12 px-4 align-middle text-fg-muted", align === "right" && "tabular text-right", className)}
      {...props}
    />
  );
}
