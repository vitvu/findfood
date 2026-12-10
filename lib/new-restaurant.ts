import { haversineMeters, norm, SCHOOL } from "./restaurants";
import { parseOsmHours } from "./osm";

export const MAX_DISTANCE_M = 1500; // chỉ nhận quán quanh trường
export const DUPLICATE_RADIUS_M = 150;

const text = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

/** Kiểm tra quán do người dùng thêm → dòng bảng restaurants (data_source = "user"). */
export function validateNewRestaurant(body: unknown) {
  if (typeof body !== "object" || body === null) return { ok: false as const, error: "Body không hợp lệ" };
  const b = body as Record<string, unknown>;

  const name = typeof b.name === "string" ? b.name.trim() : "";
  if (name.length < 2 || name.length > 100) return { ok: false as const, error: "tên quán phải dài 2-100 ký tự" };

  if (typeof b.lat !== "number" || typeof b.lng !== "number" || !Number.isFinite(b.lat) || !Number.isFinite(b.lng))
    return { ok: false as const, error: "toạ độ (lat, lng) phải là số" };
  const lat = b.lat, lng = b.lng;
  if (haversineMeters(SCHOOL, { lat, lng }) > MAX_DISTANCE_M)
    return { ok: false as const, error: `quán phải cách trường tối đa ${MAX_DISTANCE_M}m` };

  // Giờ mở cửa: cú pháp OSM, vd "06:00-14:00" hoặc "Mo-Fr 07:00-21:00; Sa,Su 08:00-22:00"
  const hoursRaw = text(b.opening_hours, 100);
  const opening_hours = hoursRaw ? parseOsmHours(hoursRaw) : null;
  if (hoursRaw && !opening_hours) return { ok: false as const, error: 'giờ mở cửa không hiểu được, ví dụ "06:00-14:00"' };

  return {
    ok: true as const,
    value: {
      name,
      lat,
      lng,
      address: text(b.address, 200) || null,
      cuisine: text(b.cuisine, 60) || null,
      opening_hours,
      added_by: text(b.added_by, 60) || "Sinh viên Greenwich",
      data_source: "user" as const,
      google_place_id: null,
      osm_id: null,
      photo_url: null,
      google_rating: null,
      google_ratings_total: 0,
      price_level: null,
    },
  };
}

/** Quán đã có: cùng tên (bỏ dấu, hoa thường) và cách < DUPLICATE_RADIUS_M. */
export function findDuplicate<T extends { name: string; lat: number; lng: number }>(
  candidate: { name: string; lat: number; lng: number },
  existing: T[],
): T | null {
  const n = norm(candidate.name.trim());
  return existing.find((r) => norm(r.name.trim()) === n && haversineMeters(r, candidate) < DUPLICATE_RADIUS_M) ?? null;
}
