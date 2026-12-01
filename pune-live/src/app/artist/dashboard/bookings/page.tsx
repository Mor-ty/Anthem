import type { Metadata } from "next";
import { CalendarDays } from "lucide-react";

import { EmptyState } from "@/features/dashboard/empty-state";

export const metadata: Metadata = {
  title: "Bookings",
};

export default function BookingsPage() {
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-ink-900 sm:text-3xl">
          Bookings
        </h1>
        <p className="mt-1.5 text-sm text-ink-500">
          Booking requests and confirmed gigs will live here.
        </p>
      </div>
      <EmptyState
        icon={CalendarDays}
        title="No bookings yet"
        description="When a venue sends you a booking request, you can review the date, venue and fee right here."
      />
    </div>
  );
}
