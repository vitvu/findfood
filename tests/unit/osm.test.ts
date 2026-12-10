import { describe, expect, it } from "vitest";
import { osmToRestaurant, parseOsmHours } from "@/lib/osm";

const day = (d: number, oh: number, om: number, ch: number, cm: number) => ({
  open: { day: d, hour: oh, minute: om }, close: { day: d, hour: ch, minute: cm },
});

describe("parseOsmHours", () => {
  it("Mo-Su một khung giờ → 7 period", () => {
    const h = parseOsmHours("Mo-Su 10:00-22:00");
    expect(h?.periods).toHaveLength(7);
    expect(h?.periods[0]).toEqual(day(1, 10, 0, 22, 0));
  });
  it("không có ngày = mọi ngày, chấp nhận khoảng trắng quanh dấu -", () => {
    expect(parseOsmHours("09:00 - 23:30")?.periods).toHaveLength(7);
  });
  it("nhiều khung giờ trong ngày", () => {
    const h = parseOsmHours("Mo-Su 11:00-14:30, 18:00-22:00");
    expect(h?.periods).toHaveLength(14);
    expect(h?.periods).toContainEqual(day(0, 18, 0, 22, 0));
  });
  it("nhiều quy tắc ngày, danh sách ngày và Su = 0", () => {
    const h = parseOsmHours("Mo-Fr 07:00-22:00; Sa,Su 08:00-23:00");
    expect(h?.periods).toHaveLength(7);
    expect(h?.periods).toContainEqual(day(6, 8, 0, 23, 0));
    expect(h?.periods).toContainEqual(day(0, 8, 0, 23, 0));
  });
  it("qua nửa đêm → close sang ngày sau", () => {
    expect(parseOsmHours("Sa 18:00-02:00")?.periods[0]).toEqual({
      open: { day: 6, hour: 18, minute: 0 }, close: { day: 0, hour: 2, minute: 0 } });
  });
  it("24/7 → mở liên tục", () => {
    expect(parseOsmHours("24/7")).toEqual({ periods: [{ open: { day: 0, hour: 0, minute: 0 } }] });
  });
  it.each([undefined, "", "Giờ mở cửa: 07:00 - 23:00. Phục vụ đồ uống", "Mo-Su sunrise-sunset", "PH off"])(
    "không hiểu → null: %s", (s) => expect(parseOsmHours(s)).toBeNull());
});

describe("osmToRestaurant", () => {
  it("map node có đủ tag", () => {
    const r = osmToRestaurant({
      type: "node", id: 42, lat: 21.03, lon: 105.78,
      tags: { amenity: "restaurant", name: "Bún chả", "addr:housenumber": "12", "addr:street": "Phạm Văn Bạch",
        cuisine: "vietnamese;noodle", opening_hours: "Mo-Su 10:00-22:00" },
    });
    expect(r).toMatchObject({ osm_id: "node/42", name: "Bún chả", address: "12 Phạm Văn Bạch",
      lat: 21.03, lng: 105.78, cuisine: "vietnamese;noodle", data_source: "osm",
      google_place_id: null, google_rating: null, photo_url: null });
    expect(r?.opening_hours?.periods).toHaveLength(7);
  });
  it("way dùng toạ độ center", () => {
    expect(osmToRestaurant({ type: "way", id: 7, center: { lat: 1, lon: 2 }, tags: { name: "X" } }))
      .toMatchObject({ osm_id: "way/7", lat: 1, lng: 2, address: null });
  });
  it("bỏ quán không có tên hoặc không có toạ độ", () => {
    expect(osmToRestaurant({ type: "node", id: 1, lat: 1, lon: 1, tags: {} })).toBeNull();
    expect(osmToRestaurant({ type: "way", id: 1, tags: { name: "X" } })).toBeNull();
  });
});
