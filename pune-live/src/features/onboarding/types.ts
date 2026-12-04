import type {
  ActType,
  AvailabilityStatus,
  MediaType,
  PerformanceFormat,
} from "@/types/database";

export interface MemberDraft {
  name: string;
  role: string;
  instagram_url: string;
  youtube_url: string;
  profile_url: string;
}

export interface PortfolioDraft {
  media_type: MediaType;
  storage_path: string | null;
  external_url: string | null;
  title: string | null;
  sort_order: number;
}

export interface AvailabilityDraft {
  available_date: string;
  start_time: string;
  end_time: string;
  status: AvailabilityStatus;
  timezone: string;
  note: string | null;
}

/** A blocked date range (YYYY-MM-DD, inclusive, Asia/Kolkata dates). */
export interface BlockedDateDraft {
  start_date: string;
  end_date: string;
  reason: string;
}

/** Accumulated state across all wizard steps. */
export interface OnboardingFormData {
  full_name: string;
  phone: string;
  act_name: string;
  act_type: ActType;
  bio: string;
  base_location: string;
  base_latitude: number | null;
  base_longitude: number | null;
  genre_names: string[];
  performance_formats: PerformanceFormat[];
  performance_duration_minutes: number;
  members: MemberDraft[];
  minimum_fee: number;
  maximum_fee: number | null;
  travel_radius_km: number;
  equipment_provided: string[];
  equipment_required: string[];
  portfolio: PortfolioDraft[];
  availability: AvailabilityDraft[];
  blocked_dates: BlockedDateDraft[];
}

export const EMPTY_ONBOARDING_DATA: OnboardingFormData = {
  full_name: "",
  phone: "",
  act_name: "",
  act_type: "solo",
  bio: "",
  base_location: "",
  base_latitude: null,
  base_longitude: null,
  genre_names: [],
  performance_formats: ["acoustic"],
  performance_duration_minutes: 60,
  members: [],
  minimum_fee: 0,
  maximum_fee: null,
  travel_radius_km: 25,
  equipment_provided: [],
  equipment_required: [],
  portfolio: [],
  availability: [],
  blocked_dates: [],
};
