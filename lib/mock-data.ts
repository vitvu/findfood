// Dữ liệu giả cùng shape với lib/types.ts — để A (UI) và C (chatbot, E2E) làm việc
// khi DB chưa có dữ liệu thật. KHÔNG dùng trong production; chatbot thật chỉ đọc từ Supabase.
import type { Restaurant } from "./types";

const review = (
  id: string, restaurant_id: string, source: "google" | "student",
  rating: number, comment: string, price_paid: number | null = null, author_name = "Sinh viên Greenwich",
) => ({ id, restaurant_id, source, author_name, rating, comment, price_paid, created_at: "2026-11-20T05:00:00Z" });

const allDay = { periods: [0, 1, 2, 3, 4, 5, 6].map((day) => ({
  open: { day, hour: 7, minute: 0 }, close: { day, hour: 21, minute: 0 } })) };

export const MOCK_RESTAURANTS: Restaurant[] = [
  {
    id: "11111111-1111-4111-8111-111111111111", google_place_id: "mock_1", name: "Cơm rang Cô Lan",
    address: "Ngõ 52 Phạm Văn Bạch, Cầu Giấy", lat: 21.0341, lng: 105.7885, photo_url: null,
    google_rating: 4.1, google_ratings_total: 86, price_level: 1, opening_hours: allDay,
    tags: ["an-nhanh", "ship-truong"],
    reviews: [
      review("r1", "11111111-1111-4111-8111-111111111111", "student", 5, "Nhanh, no, 25k một suất", 25000),
      review("r2", "11111111-1111-4111-8111-111111111111", "student", 4, "Hơi đông giờ trưa", 28000),
      review("r3", "11111111-1111-4111-8111-111111111111", "google", 4, "Cơm rang ngon, giá rẻ", null, "Google user"),
    ],
  },
  {
    id: "22222222-2222-4222-8222-222222222222", google_place_id: "mock_2", name: "Cafe Góc Học",
    address: "Golden Park, 2 Phạm Văn Bạch", lat: 21.0336, lng: 105.7881, photo_url: null,
    google_rating: 4.5, google_ratings_total: 210, price_level: 2, opening_hours: allDay,
    tags: ["wifi", "o-cam", "ngoi-hoc"],
    reviews: [
      review("r4", "22222222-2222-4222-8222-222222222222", "student", 5, "Ổ cắm mỗi bàn, ngồi cả buổi được", 45000),
      review("r5", "22222222-2222-4222-8222-222222222222", "google", 5, "Không gian yên tĩnh", null, "Google user"),
    ],
  },
  {
    id: "33333333-3333-4333-8333-333333333333", google_place_id: "mock_3", name: "Bún chả Quán Mới",
    address: "Phố Dương Đình Nghệ, Cầu Giấy", lat: 21.0392, lng: 105.7931, photo_url: null,
    google_rating: 4.3, google_ratings_total: 12, price_level: 1, opening_hours: null,
    tags: [], reviews: [], // quán chưa có review sinh viên và chưa có giá
  },
];
