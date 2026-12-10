import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const single = vi.fn();
const insert = vi.fn(() => ({ select: () => ({ single }) }));
vi.mock("@/lib/supabase/server", () => ({
  supabaseAnon: () => ({ from: () => ({ insert }) }),
}));
import { POST } from "@/app/api/reviews/route";

const id = "123e4567-e89b-12d3-a456-426614174000";
const post = (body: unknown, raw = false) =>
  POST(new NextRequest("http://x/api/reviews", {
    method: "POST", body: raw ? (body as string) : JSON.stringify(body),
  }));

beforeEach(() => { single.mockReset(); insert.mockClear(); });

describe("POST /api/reviews", () => {
  it("201 và luôn ép source = student", async () => {
    single.mockResolvedValue({ data: { id: "new" }, error: null });
    const res = await post({ restaurant_id: id, rating: 5, price_paid: 30000, source: "google" });
    expect(res.status).toBe(201);
    expect(insert).toHaveBeenCalledWith(expect.objectContaining({ source: "student", rating: 5 }));
  });
  it("400 khi dữ liệu sai, không ghi DB", async () => {
    const res = await post({ restaurant_id: id, rating: 9 });
    expect(res.status).toBe(400);
    expect(insert).not.toHaveBeenCalled();
  });
  it("400 khi body không phải JSON", async () => {
    expect((await post("{oops", true)).status).toBe(400);
  });
  it("500 khi Supabase lỗi", async () => {
    single.mockResolvedValue({ data: null, error: { message: "fk violation" } });
    expect((await post({ restaurant_id: id, rating: 3 })).status).toBe(500);
  });
});
