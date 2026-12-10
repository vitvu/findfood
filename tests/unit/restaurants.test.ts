import { describe, expect, it } from "vitest";
import {
  averagePricePaid, averageRating, filterRestaurants, haversineMeters,
  isOpenNow, parseFilters, SCHOOL,
} from "@/lib/restaurants";
import type { Restaurant, Review } from "@/lib/types";
import { MOCK_RESTAURANTS } from "@/lib/mock-data";

const rev = (o: Partial<Review>): Review => ({
  id: "r", restaurant_id: "x", source: "student", author_name: "a",
  rating: 5, comment: null, price_paid: null, created_at: "", ...o,
});
const rest = (o: Partial<Restaurant>): Restaurant => ({
  id: "1", google_place_id: null, name: "Bún chả Hàng Quạt", address: "Cầu Giấy",
  lat: SCHOOL.lat, lng: SCHOOL.lng, photo_url: null, google_rating: 4.2,
  google_ratings_total: 10, price_level: 1, opening_hours: null, reviews: [], tags: [], ...o,
});

describe("averageRating", () => {
  it("chỉ tính review sinh viên, làm tròn 1 số lẻ", () => {
    const rs = [rev({ rating: 5 }), rev({ rating: 4 }), rev({ rating: 4 }), rev({ source: "google", rating: 1 })];
    expect(averageRating(rs)).toBe(4.3);
  });
  it("null khi chưa có review", () => expect(averageRating([])).toBeNull());
});

describe("averagePricePaid", () => {
  it("TB và làm tròn 1000đ, bỏ review không có giá", () => {
    const rs = [rev({ price_paid: 25000 }), rev({ price_paid: 30000 }), rev({ price_paid: null })];
    expect(averagePricePaid(rs)).toBe(28000);
  });
  it("null khi không có giá", () => expect(averagePricePaid([rev({})])).toBeNull());
});

describe("haversineMeters", () => {
  it("0 cho cùng điểm, ~1.1km cho 0.01° vĩ độ", () => {
    expect(haversineMeters(SCHOOL, SCHOOL)).toBe(0);
    const d = haversineMeters(SCHOOL, { lat: SCHOOL.lat + 0.01, lng: SCHOOL.lng });
    expect(d).toBeGreaterThan(1090);
    expect(d).toBeLessThan(1130);
  });
});

describe("isOpenNow", () => {
  // Thứ Hai 12:00 giờ VN = 05:00 UTC
  const mondayNoon = new Date("2026-12-07T05:00:00Z");
  const hours = { periods: [{ open: { day: 1, hour: 8, minute: 0 }, close: { day: 1, hour: 21, minute: 0 } }] };
  it("mở trong khung giờ", () => expect(isOpenNow(hours, mondayNoon)).toBe(true));
  it("đóng ngoài khung giờ", () => expect(isOpenNow(hours, new Date("2026-12-07T15:00:00Z"))).toBe(false));
  it("null khi không có dữ liệu", () => expect(isOpenNow(null)).toBeNull());
  it("quán qua nửa đêm", () => {
    const late = { periods: [{ open: { day: 1, hour: 18, minute: 0 }, close: { day: 2, hour: 2, minute: 0 } }] };
    // Thứ Ba 01:00 VN = Thứ Hai 18:00 UTC
    expect(isOpenNow(late, new Date("2026-12-07T18:00:00Z"))).toBe(true);
  });
});

describe("filterRestaurants", () => {
  const cheap = rest({ id: "1", name: "Cơm rang", reviews: [rev({ price_paid: 25000 })] });
  const pricey = rest({ id: "2", name: "Lẩu nướng", reviews: [rev({ price_paid: 120000 })] });
  const unknown = rest({ id: "3", name: "Quán mới" });
  const far = rest({ id: "4", name: "Quán xa", lat: SCHOOL.lat + 0.02 });
  const all = [cheap, pricey, unknown, far];

  it("lọc theo ngân sách, giữ quán chưa có giá", () => {
    const ids = filterRestaurants(all, { maxPrice: 30000 }).map((r) => r.id);
    expect(ids).toContain("1");
    expect(ids).toContain("3");
    expect(ids).not.toContain("2");
  });
  it("lọc theo khoảng cách", () => {
    expect(filterRestaurants(all, { maxDistance: 1000 }).map((r) => r.id)).not.toContain("4");
  });
  it("tìm tên không dấu", () => {
    expect(filterRestaurants(all, { q: "com rang" }).map((r) => r.id)).toEqual(["1"]);
    expect(filterRestaurants(all, { q: "lau" }).map((r) => r.id)).toEqual(["2"]);
  });
  it("không khớp địa chỉ (tránh 'pho' khớp 'Phố'), có khớp cuisine", () => {
    const a = rest({ id: "7", name: "Cafe A", address: "Phố Duy Tân" });
    const b = rest({ id: "8", name: "Quán B", cuisine: "vietnamese;pho" });
    expect(filterRestaurants([a, b], { q: "pho" }).map((r) => r.id)).toEqual(["8"]);
  });
  it("lọc tag: phải có đủ mọi tag", () => {
    const a = rest({ id: "5", tags: ["wifi", "o-cam"] });
    const b = rest({ id: "6", tags: ["wifi"] });
    expect(filterRestaurants([a, b], { tags: ["wifi", "o-cam"] }).map((r) => r.id)).toEqual(["5"]);
  });
  it("openNow loại quán không rõ giờ", () => {
    expect(filterRestaurants(all, { openNow: true })).toHaveLength(0);
  });
  it("sắp xếp theo khoảng cách tăng dần", () => {
    const d = filterRestaurants(all, {}).map((r) => r.distance_m);
    expect(d).toEqual([...d].sort((x, y) => x - y));
  });
});

describe("parseFilters", () => {
  it("đọc query string, bỏ giá trị rác", () => {
    const f = parseFilters(new URLSearchParams("maxPrice=30000&maxDistance=abc&tags=wifi, o-cam&openNow=true"));
    expect(f).toEqual({ maxPrice: 30000, maxDistance: undefined, q: undefined, tags: ["wifi", "o-cam"], openNow: true });
  });
});

describe("tìm kiếm không dấu với chữ Đ hoa", () => {
  it("'bun dau' khớp tên quán viết hoa 'Bún Đậu'", () => {
    const r = { ...MOCK_RESTAURANTS[0], id: "x", name: "Bún Đậu Mẹt Tre", cuisine: null };
    expect(filterRestaurants([r], { q: "bun dau" }).map((x) => x.name)).toEqual(["Bún Đậu Mẹt Tre"]);
    expect(filterRestaurants([r], { q: "BÚN ĐẬU" })).toHaveLength(1);
  });
});
