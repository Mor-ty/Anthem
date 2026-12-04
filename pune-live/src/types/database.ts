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

export type VenueType =
  | "restaurant"
  | "cafe"
  | "bar_lounge"
  | "event_space"
  | "event_planner"
  | "private_customer"
  | "other";

export type EventType =
  | "live_music"
  | "private_party"
  | "corporate"
  | "festival"
  | "wedding"
  | "other";

export type EventRequestStatus =
  | "draft"
  | "submitted"
  | "matching"
  | "reviewing"
  | "closed"
  | "cancelled";

export interface VenueProfile {
  id: string;
  owner_id: string;
  business_name: string;
  venue_type: VenueType;
  contact_name: string;
  contact_phone: string;
  contact_email: string | null;
  address: string;
  locality: string;
  latitude: number | null;
  longitude: number | null;
  website_url: string | null;
  description: string | null;
  specialties: string[];
  established_year: number | null;
  why_famous: string | null;
  music_culture: string | null;
  budget_min: number | null;
  budget_max: number | null;
  created_at: string;
  updated_at: string;
}

export interface VenuePerformance {
  id: string;
  venue_id: string;
  title: string;
  event_name: string | null;
  year: number | null;
  description: string | null;
  external_url: string | null;
  sort_order: number;
  created_at: string;
}

export interface EventRequest {
  id: string;
  venue_id: string;
  title: string;
  event_type: EventType;
  event_date: string; // YYYY-MM-DD
  start_time: string; // HH:MM:SS
  end_time: string;
  address: string;
  locality: string;
  latitude: number | null;
  longitude: number | null;
  preferred_genres: string[];
  preferred_formats: PerformanceFormat[];
  budget_min: number | null;
  budget_max: number | null;
  performance_duration_minutes: number | null;
  sound_setup: string | null;
  additional_requirements: string | null;
  status: EventRequestStatus;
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

// ---------------------------------------------------------------------------
// Discovery, invitations and notifications (migration 20261205000001)
// ---------------------------------------------------------------------------

/** Row of public.discoverable_events — artist-safe event fields only. */
export interface DiscoverableEvent {
  id: string;
  title: string;
  event_type: EventType;
  event_date: string;
  start_time: string;
  end_time: string;
  locality: string;
  preferred_genres: string[];
  preferred_formats: PerformanceFormat[];
  budget_min: number | null;
  budget_max: number | null;
  performance_duration_minutes: number | null;
  sound_setup: string | null;
  additional_requirements: string | null;
  status: EventRequestStatus;
  created_at: string;
  venue_name: string;
  venue_type: VenueType;
  venue_locality: string;
}

/** Row of public.discoverable_artists — verified, public fields only. */
export interface DiscoverableArtist {
  id: string;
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
  performance_formats: PerformanceFormat[];
  equipment_provided: string[];
  verified_at: string | null;
  genres: string[];
  cover_storage_path: string | null;
  portfolio_count: number;
}

export type InvitationStatus =
  | "pending"
  | "accepted"
  | "declined"
  | "withdrawn"
  | "expired";

export interface ConflictDetails {
  kind: "blocked_date" | "unavailable_time_slot";
  event_date: string;
  timezone: string;
}

export interface EventInvitation {
  id: string;
  event_request_id: string;
  venue_id: string;
  artist_profile_id: string;
  status: InvitationStatus;
  availability_conflict: boolean;
  conflict_details: ConflictDetails | null;
  message: string | null;
  invited_by: string | null;
  invited_at: string;
  responded_at: string | null;
  created_at: string;
  updated_at: string;
}

/** Row of public.artist_invitation_inbox. */
export interface ArtistInvitationInboxRow {
  id: string;
  status: InvitationStatus;
  availability_conflict: boolean;
  message: string | null;
  invited_at: string;
  responded_at: string | null;
  event_request_id: string;
  event_title: string;
  event_type: EventType;
  event_date: string;
  start_time: string;
  end_time: string;
  event_address: string;
  event_locality: string;
  budget_min: number | null;
  budget_max: number | null;
  preferred_formats: PerformanceFormat[];
  preferred_genres: string[];
  performance_duration_minutes: number | null;
  sound_setup: string | null;
  event_status: EventRequestStatus;
  venue_name: string;
  venue_type: VenueType;
  is_past: boolean;
}

export type NotificationType =
  | "invitation_received"
  | "invitation_accepted"
  | "invitation_declined"
  | "invitation_withdrawn";

export interface AppNotification {
  id: string;
  recipient_id: string;
  type: NotificationType;
  title: string;
  message: string;
  event_request_id: string | null;
  invitation_id: string | null;
  read_at: string | null;
  created_at: string;
}

export type SendInvitationOutcome = "sent" | "already_invited" | "not_eligible";

export interface SendInvitationResultRow {
  artist_id: string;
  invitation_id: string | null;
  outcome: SendInvitationOutcome;
  availability_conflict: boolean;
}
