import { describe, it, expect } from "vitest";
import { extractQuery, parseMoney } from "@/lib/ai/extract-filters";

describe("parseMoney", () => {
  it.each([
    ["40k", 40000],
    ["40 k", 40000],
    ["35 nghìn", 35000],
    ["35 ngan", 35000],
    ["50.000đ", 50000],
    ["50000 vnd", 50000],
    ["1tr", 1000000],
    ["1,5 triệu", 1500000],
    ["ba mươi nghìn", 30000],
    ["hai lăm nghìn", 25000],
  ])("%s → %d", (text, expected) => {
    expect(parseMoney(text)).toBe(expected);
  });

  it("không có tiền → null", () => {
    expect(parseMoney("ăn gì giờ")).toBeNull();
    expect(parseMoney("3 người")).toBeNull();
  });
});

describe("extractQuery", () => {
  it("giá tối đa", () => {
    expect(extractQuery("Ăn gì dưới 40k?").filters.maxPrice).toBe(40000);
    expect(extractQuery("duoi 30 nghin").filters.maxPrice).toBe(30000);
  });

  it("'rẻ' không có số → 35k", () => {
    expect(extractQuery("quán nào rẻ rẻ gần trường").filters.maxPrice).toBe(35000);
  });

  it("nhóm người + tổng tiền → giá mỗi suất", () => {
    const r = extractQuery("4 người tổng 200k ăn gì");
    expect(r.people).toBe(4);
    expect(r.filters.maxPrice).toBe(50000);
  });

  it("số người bằng chữ", () => {
    expect(extractQuery("ba đứa ăn trưa").people).toBe(3);
  });

  it("khoảng cách", () => {
    expect(extractQuery("trong 300m").filters.maxDistance).toBe(300);
    expect(extractQuery("cách tầm 1km").filters.maxDistance).toBe(1000);
    expect(extractQuery("quán gần trường").filters.maxDistance).toBe(500);
  });

  it("tag sinh viên", () => {
    expect(extractQuery("chỗ có wifi với ổ cắm để ngồi học").filters.tags?.sort()).toEqual(
      ["ngoi-hoc", "o-cam", "wifi"],
    );
    expect(extractQuery("ăn nhanh còn vào lớp").filters.tags).toEqual(["an-nhanh"]);
    expect(extractQuery("ship tới trường được không").filters.tags).toEqual(["ship-truong"]);
  });

  it("đang mở", () => {
    expect(extractQuery("giờ này quán nào còn mở").filters.openNow).toBe(true);
    expect(extractQuery("ăn gì").filters.openNow).toBeUndefined();
  });

  it("món ăn → q, ưu tiên cụm dài", () => {
    expect(extractQuery("thèm bún chả quá").filters.q).toBe("bun cha");
    expect(extractQuery("com rang duoi 30k").filters.q).toBe("com rang");
    expect(extractQuery("phở bò").filters.q).toBe("pho");
  });

  it("câu chung chung → không lọc gì", () => {
    expect(extractQuery("Hôm nay ăn gì?")).toEqual({ filters: {} });
  });
});
