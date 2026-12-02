/**
 * Database types for Pune Live.
 *
 * These mirror supabase/migrations/*.sql. Regenerate the canonical versions
 * with `supabase gen types typescript --linked > src/types/database.ts`
 * once the Supabase CLI is linked to the project, and reconcile any drift.
 */

export type UserRole = "artist" | "venue" | "admin";
export type ActType = "solo" | "duo" | "band";
export type PerformanceFormat =
  | "acoustic"
  | "electric"
  | "unplugged"
  | "semi_acoustic"
  | "full_band"
  | "solo"
  | "duo"
  | "trio"
  | "fusion"
  | "dj";
export type VerificationStatus = "pending" | "verified" | "rejected" | "suspended";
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
  base_latitude: number | null;
  base_longitude: number | null;
  travel_radius_km: number | null;
  minimum_fee: number | null;
  maximum_fee: number | null;
  performance_duration_minutes: number | null;
  performance_format: PerformanceFormat | null;
  performance_formats: PerformanceFormat[];
  equipment_provided: string[];
  equipment_required: string[];
  verification_status: VerificationStatus;
  submitted_at: string | null;
  verified_at: string | null;
  verified_by: string | null;
  rejection_reason: string | null;
  suspended_at: string | null;
  suspended_by: string | null;
  created_at: string;
  updated_at: string;
}

export type AdminAuditAction = "approve" | "reject" | "suspend";

export interface AdminAuditLog {
  id: string;
  admin_id: string;
  artist_id: string;
  action: AdminAuditAction;
  reason: string | null;
  created_at: string;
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
  instagram_url: string | null;
  youtube_url: string | null;
  profile_url: string | null;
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

export interface ArtistBlockedDate {
  id: string;
  artist_id: string;
  start_date: string; // YYYY-MM-DD, Asia/Kolkata calendar date
  end_date: string;   // YYYY-MM-DD, inclusive
  reason: string | null; // private — never exposed publicly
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
    base_latitude: number | null;
    base_longitude: number | null;
    travel_radius_km: number;
    minimum_fee: number;
    maximum_fee: number | null;
    performance_duration_minutes: number;
    performance_format: PerformanceFormat | null;
    performance_formats: PerformanceFormat[];
    equipment_provided: string[];
    equipment_required: string[];
  };
  genre_names: string[];
  members: {
    name: string;
    role: string | null;
    instagram_url: string | null;
    youtube_url: string | null;
    profile_url: string | null;
    sort_order: number;
  }[];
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
  blocked_dates: {
    start_date: string;
    end_date: string;
    reason: string | null;
  }[];
}
