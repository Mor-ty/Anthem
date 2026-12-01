import type { LucideIcon } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <Card className="border-dashed">
      <CardContent className="flex flex-col items-center gap-3 py-14 text-center">
        <span className="flex size-12 items-center justify-center rounded-2xl bg-violet-50 text-violet-600">
          <Icon className="size-6" />
        </span>
        <h3 className="font-display text-lg font-semibold text-ink-900">{title}</h3>
        <p className="max-w-sm text-sm text-ink-500">{description}</p>
        {action}
      </CardContent>
    </Card>
  );
}
