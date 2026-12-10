import type {
  Restaurant,
  RestaurantFilters,
  RestaurantSummary,
  Review,
} from "./types";

// Greenwich Hà Nội, Golden Park, 2 Phạm Văn Bạch (toạ độ xấp xỉ — kiểm tra lại trên Google Maps)
export const SCHOOL = { lat: 21.0338, lng: 105.7878 };

const round1 = (n: number) => Math.round(n * 10) / 10;

export function haversineMeters(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number },
): number {
  const R = 6371000;
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return Math.round(2 * R * Math.asin(Math.sqrt(h)));
}

/** Điểm TB các review sinh viên (1 chữ số thập phân); null nếu chưa có. */
export function averageRating(reviews: Review[], source = "student"): number | null {
  const rs = reviews.filter((r) => r.source === source);
  if (rs.length === 0) return null;
  return round1(rs.reduce((s, r) => s + r.rating, 0) / rs.length);
}

/** Giá TB/suất từ các review có nhập giá (làm tròn 1000đ); null nếu không có. */
export function averagePricePaid(reviews: Review[]): number | null {
  const ps = reviews
    .map((r) => r.price_paid)
    .filter((p): p is number => typeof p === "number" && p > 0);
  if (ps.length === 0) return null;
  return Math.round(ps.reduce((s, p) => s + p, 0) / ps.length / 1000) * 1000;
}

/** Quán đang mở? null nếu không có dữ liệu giờ. Giờ theo Asia/Ho_Chi_Minh (UTC+7). */
export function isOpenNow(
  hours: Restaurant["opening_hours"],
  now: Date = new Date(),
): boolean | null {
  if (!hours?.periods?.length) return null;
  const vn = new Date(now.getTime() + 7 * 3600 * 1000);
  const t = vn.getUTCDay() * 1440 + vn.getUTCHours() * 60 + vn.getUTCMinutes();
  const week = 7 * 1440;
  for (const p of hours.periods) {
    const start = p.open.day * 1440 + p.open.hour * 60 + p.open.minute;
    if (!p.close) return true; // mở 24/7
    let end = p.close.day * 1440 + p.close.hour * 60 + p.close.minute;
    if (end <= start) end += week;
    if ((t >= start && t < end) || (t + week >= start && t + week < end)) return true;
  }
  return false;
}

export function summarize(r: Restaurant, now: Date = new Date()): RestaurantSummary {
  const reviews = r.reviews ?? [];
  const student = reviews.filter((x) => x.source === "student");
  return {
    ...r,
    student_rating: averageRating(reviews, "student"),
    student_review_count: student.length,
    avg_price_paid: averagePricePaid(reviews),
    distance_m: haversineMeters(SCHOOL, r),
    open_now: isOpenNow(r.opening_hours, now),
  };
}

export const norm = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").toLowerCase();

export function filterRestaurants(
  list: Restaurant[],
  f: RestaurantFilters,
  now: Date = new Date(),
): RestaurantSummary[] {
  const q = f.q ? norm(f.q.trim()) : "";
  return list
    .map((r) => summarize(r, now))
    .filter((r) => {
      // Quán chưa có giá thực tế: không loại (chưa biết), chỉ loại khi biết chắc đắt hơn
      if (f.maxPrice != null && r.avg_price_paid != null && r.avg_price_paid > f.maxPrice) return false;
      if (f.maxDistance != null && r.distance_m > f.maxDistance) return false;
      if (q && !norm(`${r.name} ${r.cuisine ?? ""}`).includes(q)) return false;
      if (f.tags?.length && !f.tags.every((t) => r.tags?.includes(t))) return false;
      if (f.openNow && r.open_now !== true) return false;
      return true;
    })
    .sort((a, b) => a.distance_m - b.distance_m);
}

export function parseFilters(sp: URLSearchParams): RestaurantFilters {
  const num = (k: string) => {
    const v = sp.get(k);
    if (v == null || v === "") return undefined;
    const n = Number(v);
    return Number.isFinite(n) && n >= 0 ? n : undefined;
  };
  const tags = sp.get("tags")?.split(",").map((t) => t.trim()).filter(Boolean);
  return {
    maxPrice: num("maxPrice"),
    maxDistance: num("maxDistance"),
    q: sp.get("q") || undefined,
    tags: tags?.length ? tags : undefined,
    openNow: sp.get("openNow") === "true" || undefined,
  };
}
