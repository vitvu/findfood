import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { SCHOOL } from "@/lib/restaurants";
import type { Restaurant } from "@/lib/types";

vi.mock("@/lib/queries", () => ({ fetchRestaurants: vi.fn(), fetchRestaurant: vi.fn() }));
import { fetchRestaurant, fetchRestaurants } from "@/lib/queries";
import { GET as list } from "@/app/api/restaurants/route";
import { GET as detail } from "@/app/api/restaurants/[id]/route";

const base: Restaurant = {
  id: "1", google_place_id: null, name: "Cơm rang", address: "Cầu Giấy",
  lat: SCHOOL.lat, lng: SCHOOL.lng, photo_url: null, google_rating: 4,
  google_ratings_total: 5, price_level: 1, opening_hours: null, tags: ["wifi"],
  reviews: [{ id: "r", restaurant_id: "1", source: "student", author_name: "a",
    rating: 4, comment: null, price_paid: 25000, created_at: "" }],
};

beforeEach(() => vi.resetAllMocks());

describe("GET /api/restaurants", () => {
  it("lọc theo query và không trả kèm reviews", async () => {
    vi.mocked(fetchRestaurants).mockResolvedValue([
      base,
      { ...base, id: "2", name: "Lẩu", tags: [], reviews: [{ ...base.reviews![0], price_paid: 150000 }] },
    ]);
    const res = await list(new NextRequest("http://x/api/restaurants?maxPrice=30000&tags=wifi"));
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(body.count).toBe(1);
    expect(body.restaurants[0]).toMatchObject({ id: "1", avg_price_paid: 25000, student_rating: 4 });
    expect(body.restaurants[0].reviews).toBeUndefined();
  });
  it("500 khi DB lỗi", async () => {
    vi.mocked(fetchRestaurants).mockRejectedValue(new Error("db down"));
    const res = await list(new NextRequest("http://x/api/restaurants"));
    expect(res.status).toBe(500);
    expect((await res.json()).error).toBe("db down");
  });
});

describe("GET /api/restaurants/[id]", () => {
  const call = (id: string) =>
    detail(new NextRequest(`http://x/api/restaurants/${id}`), { params: Promise.resolve({ id }) });
  it("trả chi tiết kèm reviews", async () => {
    vi.mocked(fetchRestaurant).mockResolvedValue(base);
    const res = await call("1");
    expect(res.status).toBe(200);
    expect((await res.json()).reviews).toHaveLength(1);
  });
  it("404 khi không có quán", async () => {
    vi.mocked(fetchRestaurant).mockResolvedValue(null);
    expect((await call("zzz")).status).toBe(404);
  });
});
