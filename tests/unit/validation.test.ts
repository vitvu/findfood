import { describe, expect, it } from "vitest";
import { validateReview } from "@/lib/validation";

const id = "123e4567-e89b-12d3-a456-426614174000";

describe("validateReview", () => {
  it("chấp nhận review hợp lệ, trim và mặc định tên", () => {
    const r = validateReview({ restaurant_id: id, rating: 4, comment: "  ngon  ", price_paid: 30000 });
    expect(r).toEqual({ ok: true, value: {
      restaurant_id: id, rating: 4, comment: "ngon", price_paid: 30000, author_name: "Sinh viên Greenwich" } });
  });
  it("giá và nhận xét là tuỳ chọn", () => {
    const r = validateReview({ restaurant_id: id, rating: 3 });
    expect(r.ok && r.value.price_paid).toBeNull();
    expect(r.ok && r.value.comment).toBeNull();
  });
  it.each([
    [{ restaurant_id: "abc", rating: 3 }],
    [{ restaurant_id: id, rating: 0 }],
    [{ restaurant_id: id, rating: 6 }],
    [{ restaurant_id: id, rating: 3.5 }],
    [{ restaurant_id: id, rating: 3, price_paid: -1 }],
    [{ restaurant_id: id, rating: 3, price_paid: 99_999_999 }],
    [null],
    ["x"],
  ])("từ chối %j", (body) => expect(validateReview(body).ok).toBe(false));
});
