import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { SCHOOL } from "@/lib/restaurants";

const single = vi.fn();
const insert = vi.fn(() => ({ select: () => ({ single }) }));
vi.mock("@/lib/supabase/server", () => ({ supabaseAnon: () => ({ from: () => ({ insert }) }) }));
vi.mock("@/lib/queries", () => ({ fetchRestaurants: vi.fn(), fetchRestaurant: vi.fn() }));
import { fetchRestaurants } from "@/lib/queries";
import { POST } from "@/app/api/restaurants/route";

const post = (body: unknown, raw = false) =>
  POST(new NextRequest("http://x/api/restaurants", { method: "POST", body: raw ? (body as string) : JSON.stringify(body) }));
const body = { name: "Bún bò cô Hà", lat: SCHOOL.lat + 0.001, lng: SCHOOL.lng, opening_hours: "06:00-14:00" };

beforeEach(() => {
  single.mockReset(); insert.mockClear();
  vi.mocked(fetchRestaurants).mockResolvedValue([]);
});

describe("POST /api/restaurants", () => {
  it("201, lưu với data_source = user", async () => {
    single.mockResolvedValue({ data: { id: "new", name: "Bún bò cô Hà" }, error: null });
    const res = await post({ ...body, data_source: "osm", google_rating: 5 });
    expect(res.status).toBe(201);
    expect(insert).toHaveBeenCalledWith(expect.objectContaining({ data_source: "user", google_rating: null }));
  });
  it("409 kèm quán cũ khi trùng", async () => {
    vi.mocked(fetchRestaurants).mockResolvedValue([{ id: "old", name: "BÚN BÒ CÔ HÀ", lat: body.lat, lng: body.lng } as never]);
    const res = await post(body);
    expect(res.status).toBe(409);
    expect((await res.json()).existing).toMatchObject({ id: "old" });
    expect(insert).not.toHaveBeenCalled();
  });
  it("400 khi dữ liệu sai hoặc JSON hỏng", async () => {
    expect((await post({ ...body, lat: SCHOOL.lat + 1 })).status).toBe(400);
    expect((await post("{oops", true)).status).toBe(400);
    expect(insert).not.toHaveBeenCalled();
  });
  it("500 khi Supabase lỗi", async () => {
    single.mockResolvedValue({ data: null, error: { message: "rls" } });
    expect((await post(body)).status).toBe(500);
  });
});
