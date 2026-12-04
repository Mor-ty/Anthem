"use client";

import { useEffect } from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

/** Shared error boundary body for dashboard routes. */
export function RouteError({
  error,
  retry,
  title = "We couldn't load this page",
}: {
  error: unknown;
  retry: () => void;
  title?: string;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="mx-auto w-full max-w-xl py-10">
      <Card>
        <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
          <span className="flex size-12 items-center justify-center rounded-2xl bg-red-50 text-red-600">
            <AlertTriangle className="size-6" />
          </span>
          <h2 className="font-display text-lg font-semibold text-ink-900">{title}</h2>
          <p className="max-w-sm text-sm text-ink-500">
            Something went wrong on our side. Check your connection and try again.
          </p>
          <Button onClick={() => retry()} variant="outline" className="mt-2">
            <RotateCcw className="size-4" /> Try again
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
