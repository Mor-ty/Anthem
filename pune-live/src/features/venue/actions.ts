"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import {
  eventRequestSchema,
  venueProfileSchema,
} from "@/features/venue/schemas";
import { createClient } from "@/lib/supabase/server";
import type { EventRequest, VenueProfile } from "@/types/database";

export type VenueResult =
  | { ok: true; venue: VenueProfile }
  | { ok: false; error: string };

export type EventResult =
  | { ok: true; event: EventRequest }
  | { ok: false; error: string };

async function requireUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/venue/login");
  return { supabase, user };
}

/** Resolve the caller's venue profile id — never trusts client input. */
async function requireVenueId(
  supabase: Awaited<ReturnType<typeof createClient>>
): Promise<{ venueId: string } | { error: string }> {
  const { data: venue } = await supabase
    .from("venue_profiles")
    .select("id")
    .maybeSingle();
  if (!venue) return { error: "Complete venue onboarding first" };
  return { venueId: venue.id as string };
}

/** Create or update the caller's venue profile (onboarding + edits). */
export async function saveVenueProfile(input: unknown): Promise<VenueResult> {
  const parsed = venueProfileSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid venue details",
    };
  }

  const { supabase, user } = await requireUser();
  const d = parsed.data;

  const { data, error } = await supabase
    .from("venue_profiles")
    .upsert(
      {
        owner_id: user.id,
        business_name: d.business_name,
        venue_type: d.venue_type,
        contact_name: d.contact_name,
        contact_phone: d.contact_phone,
        contact_email: d.contact_email || null,
        address: d.address,
        locality: d.locality,
        latitude: d.latitude,
        longitude: d.longitude,
        website_url: d.website_url || null,
        description: d.description || null,
        specialties: d.specialties,
        established_year: d.established_year,
        why_famous: d.why_famous || null,
        music_culture: d.music_culture || null,
        budget_min: d.budget_min,
        budget_max: d.budget_max,
      },
      { onConflict: "owner_id" }
    )
    .select("*")
    .single();

  if (error) return { ok: false, error: error.message };

  const venue = data as VenueProfile;

  // Replace the performances portfolio atomically-ish (delete + reinsert,
  // same pattern as artist onboarding child collections).
  const { error: delError } = await supabase
    .from("venue_performances")
    .delete()
    .eq("venue_id", venue.id);
  if (delError) return { ok: false, error: delError.message };

  if (d.performances.length > 0) {
    const { error: insError } = await supabase
      .from("venue_performances")
      .insert(
        d.performances.map((p, i) => ({
          venue_id: venue.id,
          title: p.title,
          event_name: p.event_name || null,
          year: p.year,
          description: p.description || null,
          external_url: p.external_url || null,
          sort_order: i,
        }))
      );
    if (insError) return { ok: false, error: insError.message };
  }

  revalidatePath("/venue/dashboard");
  revalidatePath("/venue/profile");
  return { ok: true, venue };
}

export type SaveEventInput = {
  /** Existing event id when editing; omit to create. */
  id?: string;
  /** true → status 'submitted' (date must not be past); false → 'draft'. */
  submit: boolean;
  data: unknown;
};

/**
 * Create or update an event request. Ownership is derived server-side from
 * the caller's venue profile — venue_id is never taken from the client.
 * Only draft/submitted requests may be edited; submitting a draft moves it
 * to 'submitted' after checking the event date is not in the past.
 */
export async function saveEventRequest(input: SaveEventInput): Promise<EventResult> {
  const parsed = eventRequestSchema.safeParse(input.data);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid event details",
    };
  }

  const { supabase } = await requireUser();
  const owned = await requireVenueId(supabase);
  if ("error" in owned) return { ok: false, error: owned.error };
  const venueId = owned.venueId;

  // Validate preferred genre names against the catalogue.
  const { data: genreRows } = await supabase.from("genres").select("name");
  const validGenres = new Set((genreRows ?? []).map((g) => g.name));
  const badGenres = parsed.data.preferred_genres.filter((g) => !validGenres.has(g));
  if (badGenres.length > 0) {
    return { ok: false, error: `Unknown genres: ${badGenres.join(", ")}` };
  }

  const d = parsed.data;
  const payload = {
    venue_id: venueId,
    title: d.title,
    event_type: d.event_type,
    event_date: d.event_date,
    start_time: `${d.start_time}:00`,
    end_time: `${d.end_time}:00`,
    address: d.address,
    locality: d.locality,
    latitude: d.latitude,
    longitude: d.longitude,
    preferred_genres: d.preferred_genres,
    preferred_formats: d.preferred_formats,
    budget_min: d.budget_min,
    budget_max: d.budget_max,
    performance_duration_minutes: d.performance_duration_minutes,
    sound_setup: d.sound_setup || null,
    additional_requirements: d.additional_requirements || null,
  };

  if (input.submit) {
    // "Today" in Asia/Kolkata — event dates are venue-local calendar dates.
    const today = new Date().toLocaleDateString("en-CA", {
      timeZone: "Asia/Kolkata",
    });
    if (d.event_date < today) {
      return { ok: false, error: "Event date cannot be in the past" };
    }
  }

  if (input.id) {
    // Editing: verify the event belongs to this venue and is editable.
    const { data: existing } = await supabase
      .from("event_requests")
      .select("id, status")
      .eq("id", input.id)
      .eq("venue_id", venueId)
      .maybeSingle();

    if (!existing) return { ok: false, error: "Event request not found" };
    if (!["draft", "submitted"].includes(existing.status)) {
      return { ok: false, error: "This request can no longer be edited" };
    }

    const { data, error } = await supabase
      .from("event_requests")
      .update({
        ...payload,
        status: input.submit ? "submitted" : existing.status,
      })
      .eq("id", input.id)
      .select("*")
      .single();

    if (error) return { ok: false, error: error.message };
    revalidatePath("/venue/dashboard/events");
    revalidatePath(`/venue/dashboard/events/${input.id}`);
    return { ok: true, event: data as EventRequest };
  }

  const { data, error } = await supabase
    .from("event_requests")
    .insert({ ...payload, status: input.submit ? "submitted" : "draft" })
    .select("*")
    .single();

  if (error) return { ok: false, error: error.message };

  revalidatePath("/venue/dashboard/events");
  revalidatePath("/venue/dashboard");
  return { ok: true, event: data as EventRequest };
}

/** Cancel a request — allowed from any non-terminal status. */
export async function cancelEventRequest(id: string): Promise<EventResult> {
  const { supabase } = await requireUser();
  const owned = await requireVenueId(supabase);
  if ("error" in owned) return { ok: false, error: owned.error };

  const { data, error } = await supabase
    .from("event_requests")
    .update({ status: "cancelled" })
    .eq("id", id)
    .eq("venue_id", owned.venueId)
    .in("status", ["draft", "submitted", "matching", "reviewing"])
    .select("*")
    .maybeSingle();

  if (error) return { ok: false, error: error.message };
  if (!data) return { ok: false, error: "Request not found or already closed" };

  revalidatePath("/venue/dashboard/events");
  revalidatePath(`/venue/dashboard/events/${id}`);
  revalidatePath("/venue/dashboard");
  return { ok: true, event: data as EventRequest };
}
