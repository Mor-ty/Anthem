import type { Metadata } from "next";
import { connection } from "next/server";

import { EventForm } from "@/features/venue/event-form";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "New event request",
};

export const instant = false;

export default async function NewEventPage() {
  await connection();
  const supabase = await createClient();
  const { data: genres } = await supabase
    .from("genres")
    .select("id, name")
    .order("name");

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-ink-900 sm:text-3xl">
          New event request
        </h1>
        <p className="mt-1.5 text-sm text-ink-500">
          Save as a draft anytime, or submit to start matching with artists.
        </p>
      </div>
      <div className="rounded-3xl border border-ink-100 bg-white p-5 shadow-sm sm:p-8">
        <EventForm genres={genres ?? []} />
      </div>
    </div>
  );
}
