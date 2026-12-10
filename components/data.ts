// Lớp gọi API cho UI. NEXT_PUBLIC_USE_MOCK=1 → dùng lib/mock-data.ts (chạy khi chưa có Supabase/API thật).
import type { RestaurantFilters, RestaurantSummary, Review } from "@/lib/types";
import { MOCK_RESTAURANTS } from "@/lib/mock-data";
import { filterRestaurants } from "@/lib/restaurants";

// TODO khi feat/c-chat-api merge: xoá 2 interface này, import từ "@/lib/ai/types" (cùng shape).
export interface ChatSuggestion {
  restaurant_id: string; name: string; reason: string; avg_price_paid: number | null;
  price_text: string; distance_m: number; student_rating: number | null; google_rating: number | null;
}
export interface ChatResponse {
  reply: string; suggestions: ChatSuggestion[]; filters_used: RestaurantFilters; relaxed: boolean;
}

export const USE_MOCK = process.env.NEXT_PUBLIC_USE_MOCK === "1";

export type RestaurantDetail = RestaurantSummary & { reviews: Review[]; tags: string[] };

export interface ReviewInput {
  restaurant_id: string;
  rating: number;
  comment?: string;
  price_paid?: number;
  author_name?: string;
}

function toQuery(f: RestaurantFilters): string {
  const sp = new URLSearchParams();
  if (f.maxPrice != null) sp.set("maxPrice", String(f.maxPrice));
  if (f.maxDistance != null) sp.set("maxDistance", String(f.maxDistance));
  if (f.q) sp.set("q", f.q);
  if (f.tags?.length) sp.set("tags", f.tags.join(","));
  if (f.openNow) sp.set("openNow", "true");
  return sp.toString();
}

async function json<T>(res: Response): Promise<T> {
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((body as { error?: string }).error ?? `Lỗi ${res.status}`);
  return body as T;
}

export async function getRestaurants(f: RestaurantFilters = {}): Promise<RestaurantSummary[]> {
  if (USE_MOCK) return filterRestaurants(MOCK_RESTAURANTS, f).map(({ reviews: _r, ...r }) => r);
  const data = await json<{ restaurants: RestaurantSummary[] }>(await fetch(`/api/restaurants?${toQuery(f)}`));
  return data.restaurants;
}

export async function getRestaurant(id: string): Promise<RestaurantDetail | null> {
  if (USE_MOCK) {
    const r = filterRestaurants(MOCK_RESTAURANTS, {}).find((x) => x.id === id);
    return r ? { ...r, reviews: r.reviews ?? [], tags: r.tags ?? [] } : null;
  }
  const res = await fetch(`/api/restaurants/${id}`);
  if (res.status === 404) return null;
  const r = await json<RestaurantSummary>(res);
  return { ...r, reviews: r.reviews ?? [], tags: r.tags ?? [] };
}

export async function postReview(input: ReviewInput): Promise<Review> {
  if (USE_MOCK) {
    return {
      id: crypto.randomUUID(), restaurant_id: input.restaurant_id, source: "student",
      author_name: input.author_name || "Sinh viên Greenwich", rating: input.rating,
      comment: input.comment ?? null, price_paid: input.price_paid ?? null, created_at: new Date().toISOString(),
    };
  }
  return json<Review>(await fetch("/api/reviews", {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(input),
  }));
}

export async function askChat(message: string, history: { role: "user" | "assistant"; content: string }[] = []): Promise<ChatResponse> {
  if (USE_MOCK) {
    const k = message.match(/(\d+)\s*k/i);
    const filters: RestaurantFilters = k ? { maxPrice: Number(k[1]) * 1000 } : {};
    const list = filterRestaurants(MOCK_RESTAURANTS, filters).slice(0, 3);
    return {
      reply: list.length ? `Gợi ý ${list.length} quán hợp với bạn (dữ liệu mẫu):` : "Chưa có quán nào khớp.",
      suggestions: list.map((r) => ({
        restaurant_id: r.id, name: r.name, reason: "Gần trường, phù hợp ngân sách.",
        avg_price_paid: r.avg_price_paid,
        price_text: r.avg_price_paid == null ? "chưa có giá thực tế" : `~${r.avg_price_paid.toLocaleString("vi-VN")}đ/suất`,
        distance_m: r.distance_m, student_rating: r.student_rating, google_rating: r.google_rating,
      })),
      filters_used: filters, relaxed: false,
    };
  }
  return json<ChatResponse>(await fetch("/api/chat", {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ message, history }),
  }));
}
