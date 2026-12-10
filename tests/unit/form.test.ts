import { describe, expect, it } from "vitest";
import { buildFormChoices, parseFormRow, Q } from "@/lib/form";

describe("buildFormChoices", () => {
  it("tên trùng thì kèm địa chỉ, không có địa chỉ thì kèm khoảng cách; nhãn luôn duy nhất", () => {
    const out = buildFormChoices([
      { id: "a", name: "Highlands Coffee", address: "1 Duy Tân", distance_m: 100 },
      { id: "b", name: "Highlands Coffee", address: null, distance_m: 450 },
      { id: "c", name: "Phở Thìn", address: null, distance_m: 50 },
      { id: "d", name: "highlands coffee ", address: "1 Duy Tân", distance_m: 100 },
    ]);
    expect(out.map((c) => c.label)).toEqual([
      "Highlands Coffee — 1 Duy Tân", "Highlands Coffee — cách 450m", "Phở Thìn", "highlands coffee — 1 Duy Tân (2)",
    ]);
    expect(out.map((c) => c.id)).toEqual(["a", "b", "c", "d"]);
  });
});

describe("parseFormRow", () => {
  const header = ["Dấu thời gian", Q.restaurant, Q.rating, Q.price, Q.comment, Q.tags, Q.name];
  const PHO = "123e4567-e89b-12d3-a456-426614174000";
  const choices = { "Phở Thìn": PHO };
  const tagByLabel = { "Có wifi": "wifi", "Có ổ cắm": "o-cam" };

  it("đọc theo tiêu đề cột, bỏ cột thời gian", () => {
    const r = parseFormRow(header, ["1/1/2026", "Phở Thìn", "4", "35000", "Ngon", "Có wifi, Có ổ cắm", "Minh"], choices, tagByLabel);
    expect(r).toEqual({ ok: true, review: { restaurant_id: PHO, rating: 4, price_paid: 35000, comment: "Ngon", author_name: "Minh" }, tags: ["wifi", "o-cam"] });
  });
  it.each([["30k", 30000], ["30.000đ", 30000], ["30", 30000], ["", null]])("giá %s → %s", (raw, want) => {
    const r = parseFormRow(header, ["", "Phở Thìn", "5", raw, "", "", ""], choices, tagByLabel);
    expect(r.ok && r.review.price_paid).toBe(want);
  });
  it("lỗi khi không khớp quán hoặc sao sai", () => {
    expect(parseFormRow(header, ["", "Quán ma", "5", "", "", "", ""], choices, tagByLabel).ok).toBe(false);
    expect(parseFormRow(header, ["", "Phở Thìn", "9", "", "", "", ""], choices, tagByLabel).ok).toBe(false);
  });
  it("bỏ qua tag lạ", () => {
    const r = parseFormRow(header, ["", "Phở Thìn", "5", "", "", "Có wifi, Bay được", ""], choices, tagByLabel);
    expect(r.ok && r.tags).toEqual(["wifi"]);
  });
});
