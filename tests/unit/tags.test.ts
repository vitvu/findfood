import { describe, expect, it } from "vitest";
import { resolveTagRows } from "@/lib/tags";

const restaurants = [{ id: "r1", name: "Cơm rang Cô Lan" }, { id: "r2", name: "Cafe Góc Học" }];
const tags = [{ id: 1, slug: "wifi" }, { id: 2, slug: "o-cam" }];

describe("resolveTagRows", () => {
  it("khớp tên không phân biệt hoa thường/khoảng trắng, bỏ trùng", () => {
    const out = resolveTagRows({ "  cafe góc học ": ["wifi", "o-cam", "wifi"] }, restaurants, tags);
    expect(out.rows).toEqual([{ restaurant_id: "r2", tag_id: 1 }, { restaurant_id: "r2", tag_id: 2 }]);
    expect(out.unknownRestaurants).toEqual([]);
    expect(out.unknownTags).toEqual([]);
  });
  it("báo quán và tag không tồn tại", () => {
    const out = resolveTagRows({ "Quán ma": ["wifi"], "Cơm rang Cô Lan": ["bay-duoc"] }, restaurants, tags);
    expect(out.rows).toEqual([]);
    expect(out.unknownRestaurants).toEqual(["Quán ma"]);
    expect(out.unknownTags).toEqual(["bay-duoc"]);
  });
});
