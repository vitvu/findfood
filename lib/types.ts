export type ReviewSource = "google" | "student";

export interface Review {
  id: string;
  restaurant_id: string;
  source: ReviewSource;
  author_name: string;
  rating: number;
  comment: string | null;
  price_paid: number | null;
  created_at: string;
}

export interface OpeningPeriod {
  open: { day: number; hour: number; minute: number };
  close?: { day: number; hour: number; minute: number };
}

export interface Restaurant {
  id: string;
  google_place_id: string | null;
  osm_id?: string | null;
  name: string;
  address: string | null;
  lat: number;
  lng: number;
  photo_url: string | null;
  google_rating: number | null;
  google_ratings_total: number | null;
  price_level: number | null;
  cuisine?: string | null;
  // Từ Google Maps (supabase/003_gmaps.sql), có thể không có
  photos?: string[] | null;
  phone?: string | null;
  price_text?: string | null;
  opening_hours: { periods: OpeningPeriod[] } | null;
  reviews?: Review[];
  tags?: string[]; // slug
}

export interface RestaurantSummary extends Restaurant {
  student_rating: number | null;
  student_review_count: number;
  avg_price_paid: number | null;
  distance_m: number;
  open_now: boolean | null;
}

export interface RestaurantFilters {
  maxPrice?: number;
  maxDistance?: number;
  q?: string;
  tags?: string[];
  openNow?: boolean;
}

export type TagSlug = "o-cam" | "wifi" | "ngoi-hoc" | "an-nhanh" | "ship-truong";
