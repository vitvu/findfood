import { describe, expect, it } from "vitest";
import { findDuplicate, validateNewRestaurant } from "@/lib/new-restaurant";
import { SCHOOL } from "@/lib/restaurants";

const ok = { name: "  Bún bò cô Hà ", lat: SCHOOL.lat + 0.001, lng: SCHOOL.lng, address: "Ngõ 20 Duy Tân",
  cuisine: "bún", opening_hours: "06:00-14:00", added_by: "Lan" };

describe("validateNewRestaurant", () => {
  it("chuẩn hoá và chấp nhận quán hợp lệ", () => {
    const r = validateNewRestaurant(ok);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.value).toMatchObject({ name: "Bún bò cô Hà", address: "Ngõ 20 Duy Tân", cuisine: "bún",
      added_by: "Lan", data_source: "user", google_place_id: null, osm_id: null, google_rating: null });
    expect(r.value.opening_hours?.periods).toHaveLength(7);
  });
  it("chỉ cần tên + toạ độ; tên người thêm mặc định", () => {
    const r = validateNewRestaurant({ name: "Xôi", lat: SCHOOL.lat, lng: SCHOOL.lng });
    expect(r.ok && r.value).toMatchObject({ address: null, cuisine: null, opening_hours: null, added_by: "Sinh viên Greenwich" });
  });
  it.each([
    [{ ...ok, name: "a" }, "tên"],
    [{ ...ok, name: "x".repeat(101) }, "tên"],
    [{ ...ok, lat: "21" }, "toạ độ"],
    [{ ...ok, lat: SCHOOL.lat + 0.02 }, "1500m"],
    [{ ...ok, opening_hours: "sáng tới trưa" }, "giờ"],
    [null, "Body"],
  ])("từ chối %j", (body, msg) => {
    const r = validateNewRestaurant(body);
    expect(r.ok).toBe(false);
    expect(!r.ok && r.error).toContain(msg);
  });
});

describe("findDuplicate", () => {
  const existing = [{ id: "1", name: "Bún Bò Cô Hà", lat: SCHOOL.lat + 0.0012, lng: SCHOOL.lng }];
  it("trùng khi cùng tên (bỏ dấu/hoa) và cách < 150m", () => {
    expect(findDuplicate({ name: "bun bo co ha", lat: SCHOOL.lat + 0.001, lng: SCHOOL.lng }, existing)?.id).toBe("1");
  });
  it("không trùng khi cùng tên nhưng xa (chi nhánh khác)", () => {
    expect(findDuplicate({ name: "Bún bò cô Hà", lat: SCHOOL.lat + 0.005, lng: SCHOOL.lng }, existing)).toBeNull();
  });
  it("không trùng khi gần nhưng khác tên", () => {
    expect(findDuplicate({ name: "Phở gà", lat: SCHOOL.lat + 0.001, lng: SCHOOL.lng }, existing)).toBeNull();
  });
});
