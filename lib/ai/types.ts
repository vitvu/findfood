import type { RestaurantFilters } from "@/lib/types";

export interface ChatTurn {
  role: "user" | "assistant";
  content: string;
}

export interface ChatRequest {
  message: string;
  history?: ChatTurn[];
}

export interface ChatSuggestion {
  restaurant_id: string;
  name: string;
  reason: string;
  /** Luôn lấy từ DB, không bao giờ từ model. null = chưa có giá thực tế. */
  avg_price_paid: number | null;
  price_text: string;
  distance_m: number;
  student_rating: number | null;
  google_rating: number | null;
  /** Thêm để UI vẽ card quán (tuỳ chọn, đều lấy từ DB). */
  google_ratings_total?: number | null;
  photo_url?: string | null;
  cuisine?: string | null;
  address?: string | null;
  open_now?: boolean | null;
  lat?: number;
  lng?: number;
}

export interface ChatResponse {
  reply: string;
  suggestions: ChatSuggestion[];
  filters_used: RestaurantFilters;
  /** true nếu đã phải nới điều kiện vì không có quán khớp. */
  relaxed: boolean;
}

/** Kết quả rút từ câu hỏi: bộ lọc + thông tin phụ. */
export interface ExtractedQuery {
  filters: RestaurantFilters;
  people?: number;
}
