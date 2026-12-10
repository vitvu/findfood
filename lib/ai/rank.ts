import type { RestaurantFilters, RestaurantSummary } from "@/lib/types";
import { formatDistance, TAG_LABELS } from "./format";

/** Điểm xếp hạng khi không dùng model: ưu tiên điểm SV, gần, có giá thật, đang mở. */
export function score(r: RestaurantSummary): number {
  const rating = r.student_rating ?? r.google_rating ?? 3;
  return (
    rating -
    r.distance_m / 1000 +
    (r.avg_price_paid !== null ? 0.2 : 0) +
    (r.open_now === false ? -1 : 0)
  );
}

export function rankRestaurants(list: RestaurantSummary[]): RestaurantSummary[] {
  return [...list].sort((a, b) => score(b) - score(a));
}

/** Lý do dựng từ dữ kiện thật, không có số liệu tự đặt ra. */
export function ruleReason(r: RestaurantSummary, filters: RestaurantFilters): string {
  const parts: string[] = [];
  parts.push(
    r.student_rating !== null
      ? `SV chấm ${r.student_rating}★ (${r.student_review_count} lượt)`
      : "chưa có đánh giá sinh viên",
  );
  if (r.google_rating !== null) parts.push(`Google Maps ${r.google_rating}★`);
  parts.push(`cách trường ${formatDistance(r.distance_m)}`);
  const own = r.tags ?? [];
  const wanted = filters.tags?.length ? filters.tags : own;
  const tagText = wanted.filter((t) => own.includes(t)).map((t) => TAG_LABELS[t] ?? t);
  if (tagText.length) parts.push(tagText.join(", "));
  if (r.open_now === true) parts.push("đang mở");
  return parts.join(" · ");
}
