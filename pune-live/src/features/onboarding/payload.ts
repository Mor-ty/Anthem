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
      travel_radius_km: data.travel_radius_km,
      minimum_fee: data.minimum_fee,
      maximum_fee: data.maximum_fee,
      performance_duration_minutes: data.performance_duration_minutes,
      performance_format: data.performance_format,
      equipment_provided: data.equipment_provided,
      equipment_required: data.equipment_required,
    },
    genre_names: data.genre_names,
    members: data.members.map((m, i) => ({
      name: m.name,
      role: m.role || null,
      sort_order: i,
    })),
    portfolio: data.portfolio,
    availability: data.availability.map((a) => ({ ...a, note: null })),
  };
}
