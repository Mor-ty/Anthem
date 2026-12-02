import type { OnboardingPayload } from "@/types/database";
import type { OnboardingFormData } from "@/features/onboarding/types";

/** Converts accumulated wizard state into the RPC payload shape. */
export function buildOnboardingPayload(
  data: OnboardingFormData,
  artistId: string
): OnboardingPayload {
  return {
    artist_id: artistId,
    profile: {
      full_name: data.full_name,
      phone: data.phone,
    },
    artist: {
      act_name: data.act_name,
      act_type: data.act_type,
      bio: data.bio || null,
      base_location: data.base_location,
      base_latitude: data.base_latitude,
      base_longitude: data.base_longitude,
      travel_radius_km: data.travel_radius_km,
      minimum_fee: data.minimum_fee,
      maximum_fee: data.maximum_fee,
      performance_duration_minutes: data.performance_duration_minutes,
      performance_format: data.performance_formats[0] ?? null,
      performance_formats: data.performance_formats,
      equipment_provided: data.equipment_provided,
      equipment_required: data.equipment_required,
    },
    genre_names: data.genre_names,
    members: data.members.map((m, i) => ({
      name: m.name,
      role: m.role || null,
      instagram_url: m.instagram_url || null,
      youtube_url: m.youtube_url || null,
      profile_url: m.profile_url || null,
      sort_order: i,
    })),
    portfolio: data.portfolio,
    availability: data.availability.map((a) => ({ ...a, note: null })),
    blocked_dates: data.blocked_dates.map((b) => ({
      start_date: b.start_date,
      end_date: b.end_date,
      reason: b.reason || null,
    })),
  };
}
