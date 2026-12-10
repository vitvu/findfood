// Dữ liệu giả cho test và E2E của chatbot. KHÔNG dùng cho chatbot thật.
import type { RestaurantFilters, RestaurantSummary } from "@/lib/types";
import type { RestaurantSource } from "./data";
import { normalizeVi } from "./normalize";

const base = { lat: 21.034, lng: 105.788, google_ratings_total: 50, price_level: 1, google_place_id: null, photo_url: null, opening_hours: null };

export const MOCK_RESTAURANTS: RestaurantSummary[] = [
  { ...base, id: "11111111-1111-4111-8111-111111111111", name: "Cơm rang Cô Lan", address: "Ngõ 52 Phạm Văn Bạch",
    google_rating: 4.1, student_rating: 4.5, student_review_count: 2, avg_price_paid: 27000,
    distance_m: 98, open_now: true, tags: ["an-nhanh", "ship-truong"] },
  { ...base, id: "22222222-2222-4222-8222-222222222222", name: "Green Cafe", address: "Golden Park, Cầu Giấy",
    google_rating: 4.4, student_rating: 4.2, student_review_count: 5, avg_price_paid: 45000,
    distance_m: 300, open_now: true, tags: ["wifi", "o-cam", "ngoi-hoc"] },
  { ...base, id: "33333333-3333-4333-8333-333333333333", name: "Phở Hà Thành", address: "15 Dương Đình Nghệ",
    google_rating: 4.3, student_rating: 4.0, student_review_count: 3, avg_price_paid: 40000,
    distance_m: 450, open_now: true, tags: [] },
  { ...base, id: "44444444-4444-4444-8444-444444444444", name: "Bún chả Hương", address: "Ngõ 7 Duy Tân",
    google_rating: 4.0, student_rating: null, student_review_count: 0, avg_price_paid: 35000,
    distance_m: 600, open_now: false, tags: ["an-nhanh"] },
  { ...base, id: "55555555-5555-4555-8555-555555555555", name: "Bánh mì mới mở", address: "Phạm Văn Bạch",
    google_rating: null, google_ratings_total: 0, student_rating: null, student_review_count: 0,
    avg_price_paid: null, distance_m: 200, open_now: null, tags: [] },
];

/** Bộ lọc tạm trên một danh sách cố định, chỉ để test/eval. Giống filterRestaurants() của B: q tìm trong tên + cuisine, không tìm địa chỉ. */
export function createFixtureSource(list: RestaurantSummary[]): RestaurantSource {
  return async (f: RestaurantFilters) =>
    list
      .filter(
        (r) =>
          (f.maxPrice === undefined || r.avg_price_paid === null || r.avg_price_paid <= f.maxPrice) &&
          (f.maxDistance === undefined || r.distance_m <= f.maxDistance) &&
          (!f.q || normalizeVi(`${r.name} ${r.cuisine ?? ""}`).includes(normalizeVi(f.q))) &&
          (!f.tags?.length || f.tags.every((t) => (r.tags ?? []).includes(t))) &&
          (!f.openNow || r.open_now === true),
      )
      .sort((a, b) => a.distance_m - b.distance_m);
}

export const mockSource: RestaurantSource = createFixtureSource(MOCK_RESTAURANTS);
