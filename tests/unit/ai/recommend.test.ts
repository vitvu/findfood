import { describe, it, expect } from "vitest";
import { recommend } from "@/lib/ai/recommend";
import { formatPrice } from "@/lib/ai/format";
import { relaxSteps } from "@/lib/ai/relax";
import type { ChatModel } from "@/lib/ai/model";
import { MOCK_RESTAURANTS, mockSource } from "@/lib/ai/fixtures";

describe("formatPrice", () => {
  it("null → chưa có giá thực tế", () => {
    expect(formatPrice(null)).toBe("chưa có giá thực tế");
  });
  it("định dạng VND", () => {
    expect(formatPrice(27000)).toBe("~27.000đ/suất");
  });
});

describe("relaxSteps", () => {
  it("nới theo thứ tự openNow → khoảng cách → giá → tag, giữ món", () => {
    const steps = relaxSteps({ openNow: true, maxDistance: 200, maxPrice: 20000, tags: ["wifi"], q: "pho" });
    expect(steps.map((s) => Object.keys(s).sort().join(","))).toEqual([
      "maxDistance,maxPrice,openNow,q,tags",
      "maxDistance,maxPrice,q,tags",
      "maxPrice,q,tags",
      "q,tags",
      "q",
    ]);
  });
});

describe("recommend (luật, không model)", () => {
  it("trả 1–3 quán, giá lấy từ DB", async () => {
    const r = await recommend({ message: "ăn gì dưới 40k" }, { source: mockSource });
    expect(r.suggestions.length).toBeGreaterThan(0);
    expect(r.suggestions.length).toBeLessThanOrEqual(3);
    for (const s of r.suggestions) {
      const db = MOCK_RESTAURANTS.find((x) => x.id === s.restaurant_id)!;
      expect(s.avg_price_paid).toBe(db.avg_price_paid);
      expect(s.price_text).toBe(formatPrice(db.avg_price_paid));
    }
    expect(r.filters_used.maxPrice).toBe(40000);
  });

  it("tag ngồi học → quán cafe có tag", async () => {
    const r = await recommend({ message: "chỗ có wifi ngồi học" }, { source: mockSource });
    expect(r.suggestions[0].name).toMatch(/Cafe/i);
    expect(r.relaxed).toBe(false);
  });

  it("không quán nào khớp → nới điều kiện và báo", async () => {
    const r = await recommend({ message: "phở dưới 5k trong 10m" }, { source: mockSource });
    expect(r.relaxed).toBe(true);
    expect(r.reply).toMatch(/nới/);
  });

  it("món không có trong DB → không gợi ý bừa", async () => {
    const r = await recommend({ message: "có pizza không" }, { source: mockSource });
    expect(r.suggestions).toEqual([]);
    expect(r.reply).toMatch(/không tìm thấy/i);
  });
});

describe("recommend (có model)", () => {
  it("loại id model bịa, ghi đè giá bằng giá DB", async () => {
    const real = MOCK_RESTAURANTS[0];
    const model: ChatModel = {
      async pick() {
        return {
          reply: "Gợi ý cho bạn",
          picks: [
            { restaurant_id: "khong-ton-tai", reason: "quán bịa" },
            { restaurant_id: real.id, reason: "rẻ, gần" },
          ],
        };
      },
    };
    const r = await recommend({ message: "ăn gì" }, { source: mockSource, model });
    expect(r.suggestions.map((s) => s.restaurant_id)).toEqual([real.id]);
    expect(r.suggestions[0].avg_price_paid).toBe(real.avg_price_paid);
  });

  it("model lỗi → fallback luật, vẫn trả kết quả", async () => {
    const model: ChatModel = { async pick() { throw new Error("timeout"); } };
    const r = await recommend({ message: "ăn gì" }, { source: mockSource, model });
    expect(r.suggestions.length).toBeGreaterThan(0);
  });

  it("model chọn toàn id bịa → fallback luật", async () => {
    const model: ChatModel = {
      async pick() { return { reply: "x", picks: [{ restaurant_id: "fake", reason: "x" }] }; },
    };
    const r = await recommend({ message: "ăn gì" }, { source: mockSource, model });
    expect(r.suggestions.length).toBeGreaterThan(0);
    expect(r.suggestions.every((s) => s.restaurant_id !== "fake")).toBe(true);
  });

  it("model cố ý trả picks rỗng (câu ngoài lề) → không ép gợi ý quán", async () => {
    const model: ChatModel = {
      async pick() { return { reply: "Mình chỉ gợi ý quán ăn thôi nha.", picks: [] }; },
    };
    const r = await recommend({ message: "giải tích phân giúp mình" }, { source: mockSource, model });
    expect(r.suggestions).toEqual([]);
    expect(r.reply).toBe("Mình chỉ gợi ý quán ăn thôi nha.");
  });
});
