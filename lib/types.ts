// STUB TẠM của vai C — viết theo hợp đồng trong CLAUDE.md vì code của B chưa được push.
// Khi B push lib/types.ts thật: lấy bản của B, xoá stub này.
export type TagSlug = "o-cam" | "wifi" | "ngoi-hoc" | "an-nhanh" | "ship-truong";

export interface Review {
  id: string;
  restaurant_id: string;
  source: "google" | "student";
  author_name: string | null;
  rating: number;
  comment: string | null;
  price_paid: number | null;
  created_at: string;
}

export interface RestaurantSummary {
  id: string;
  name: string;
  address: string | null;
  lat: number;
  lng: number;
  google_rating: number | null;
  google_ratings_total: number | null;
  price_level: number | null;
  student_rating: number | null;
  student_review_count: number;
  avg_price_paid: number | null;
  distance_m: number;
  open_now: boolean | null;
  tags: string[];
  reviews?: Review[];
}

export interface RestaurantFilters {
  maxPrice?: number;
  maxDistance?: number;
  q?: string;
  tags?: string[];
  openNow?: boolean;
}
