import type {
  EventRequestStatus,
  EventType,
  VenueType,
} from "@/types/database";

export const VENUE_TYPES: VenueType[] = [
  "restaurant",
  "cafe",
  "bar_lounge",
  "event_space",
  "event_planner",
  "private_customer",
  "other",
];

export const VENUE_TYPE_LABELS: Record<VenueType, string> = {
  restaurant: "Restaurant",
  cafe: "Cafe",
  bar_lounge: "Bar / Lounge",
  event_space: "Event space",
  event_planner: "Event planner",
  private_customer: "Private customer",
  other: "Other",
};

export const EVENT_TYPES: EventType[] = [
  "live_music",
  "private_party",
  "corporate",
  "festival",
  "wedding",
  "other",
];

export const EVENT_TYPE_LABELS: Record<EventType, string> = {
  live_music: "Live music night",
  private_party: "Private party",
  corporate: "Corporate event",
  festival: "Festival / showcase",
  wedding: "Wedding / reception",
  other: "Other",
};

export const EVENT_STATUSES: EventRequestStatus[] = [
  "draft",
  "submitted",
  "matching",
  "reviewing",
  "closed",
  "cancelled",
];

export const EVENT_STATUS_LABELS: Record<EventRequestStatus, string> = {
  draft: "Draft",
  submitted: "Submitted",
  matching: "Matching artists",
  reviewing: "Reviewing artists",
  closed: "Closed",
  cancelled: "Cancelled",
};

export const VENUE_SPECIALTIES: string[] = [
  "Live music",
  "Open mic",
  "Stand-up comedy",
  "DJ / electronic nights",
  "Acoustic sessions",
  "Classical / folk",
  "Private events",
  "Corporate gigs",
  "Festivals / showcases",
  "Jam sessions",
];

export const PERFORMANCE_FORMAT_LABELS: Record<string, string> = {
  acoustic: "Acoustic",
  electric: "Electric",
  unplugged: "Unplugged",
  semi_acoustic: "Semi-acoustic",
  full_band: "Full band",
  solo: "Solo",
  duo: "Duo",
  trio: "Trio",
  fusion: "Fusion",
  dj: "DJ / Electronic",
};
