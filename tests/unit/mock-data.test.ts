import { describe, expect, it } from "vitest";
import { MOCK_RESTAURANTS } from "@/lib/mock-data";
import { filterRestaurants } from "@/lib/restaurants";

describe("MOCK_RESTAURANTS", () => {
  it("đi qua bộ lọc thật, quán chưa có giá vẫn hiện", () => {
    const out = filterRestaurants(MOCK_RESTAURANTS, { maxPrice: 30000 });
    expect(out.map((r) => r.name)).toEqual(["Cơm rang Cô Lan", "Bún chả Quán Mới"].sort(
      (a, b) => out.findIndex((r) => r.name === a) - out.findIndex((r) => r.name === b)));
    expect(out.find((r) => r.name === "Cơm rang Cô Lan")?.avg_price_paid).toBe(27000);
  });
});
