/**
 * Database types for Pune Live.
 *
 * These mirror supabase/migrations/*.sql. Regenerate the canonical versions
 * with `supabase gen types typescript --linked > src/types/database.ts`
 * once the Supabase CLI is linked to the project, and reconcile any drift.
 */

export type UserRole = "artist" | "venue" | "admin";
export type ActType = "solo" | "duo" | "band";
export type PerformanceFormat = "acoustic" | "electric" | "unplugged" | "fusion" | "dj";
export type VerificationStatus = "pending" | "verified" | "rejected";
export type MediaType = "image" | "audio" | "video";
export type AvailabilityStatus = "available" | "unavailable" | "tentative";

export interface Profile {
  id: string;
  full_name: string | null;
  phone: string | null;
  role: UserRole;
  created_at: string;
  updated_at: string;
}

export interface ArtistProfile {
  id: string;
  owner_id: string;
  act_name: string;
  act_type: ActType;
  bio: string | null;
  base_location: string | null;
  travel_radius_km: number | null;
  minimum_fee: number | null;
  maximum_fee: number | null;
  performance_duration_minutes: number | null;
  performance_format: PerformanceFormat | null;
  equipment_provided: string[];
  equipment_required: string[];
  verification_status: VerificationStatus;
  created_at: string;
  updated_at: string;
}

export interface Genre {
  id: string;
  name: string;
  created_at: string;
}

export interface ArtistGenre {
  artist_id: string;
  genre_id: string;
}

export interface ArtistMember {
  id: string;
  artist_id: string;
  name: string;
  role: string | null;
  sort_order: number;
  created_at: string;
}

export interface ArtistPortfolioItem {
  id: string;
  artist_id: string;
  media_type: MediaType;
  storage_path: string | null;
  external_url: string | null;
  title: string | null;
  sort_order: number;
  created_at: string;
}

export interface ArtistAvailability {
  id: string;
  artist_id: string;
  available_date: string; // YYYY-MM-DD
  start_time: string; // HH:MM:SS
  end_time: string;
  status: AvailabilityStatus;
  timezone: string;
  note: string | null;
  created_at: string;
}

/** Payload accepted by public.submit_artist_onboarding(jsonb). */
export interface OnboardingPayload {
  artist_id: string;
  profile: {
    full_name: string;
    phone: string;
  };
  artist: {
    act_name: string;
    act_type: ActType;
    bio: string | null;
    base_location: string;
    travel_radius_km: number;
    minimum_fee: number;
    maximum_fee: number | null;
    performance_duration_minutes: number;
    performance_format: PerformanceFormat;
    equipment_provided: string[];
    equipment_required: string[];
  };
  genre_names: string[];
  members: { name: string; role: string | null; sort_order: number }[];
  portfolio: {
    media_type: MediaType;
    storage_path: string | null;
    external_url: string | null;
    title: string | null;
    sort_order: number;
  }[];
  availability: {
    available_date: string;
    start_time: string;
    end_time: string;
    status: AvailabilityStatus;
    timezone: string;
    note: string | null;
  }[];
}
