import { test, expect } from "@playwright/test";

// Mỗi test dùng IP riêng để không đụng rate limit 10 câu/phút.
let n = 0;
const headers = () => ({ "x-forwarded-for": `203.0.113.${++n}` });

test("server chạy ở chế độ mock", async ({ request }) => {
  const res = await request.get("/api/chat");
  expect(res.ok()).toBeTruthy();
  expect(await res.json()).toEqual({ status: "ok", mode: "mock" });
});

test("hỏi theo ngân sách → 2–3 quán, quán nào cũng có giá hoặc 'chưa có giá thực tế'", async ({ request }) => {
  const res = await request.post("/api/chat", { data: { message: "Ăn gì dưới 40k gần trường?" }, headers: headers() });
  expect(res.status()).toBe(200);
  const body = await res.json();
  expect(body.filters_used.maxPrice).toBe(40000);
  expect(body.suggestions.length).toBeGreaterThanOrEqual(1);
  expect(body.suggestions.length).toBeLessThanOrEqual(3);
  for (const s of body.suggestions) {
    expect(s.restaurant_id).toBeTruthy();
    expect(s.price_text).toMatch(/đ\/suất|chưa có giá thực tế/);
  }
  expect(body.reply).toContain("[mock]");
});

test("hỏi tag học tập → quán có wifi", async ({ request }) => {
  const res = await request.post("/api/chat", { data: { message: "chỗ có wifi ngồi học" }, headers: headers() });
  const body = await res.json();
  expect(body.filters_used.tags).toContain("wifi");
  expect(body.suggestions[0].name).toMatch(/cafe/i);
});

test("có lịch sử hội thoại vẫn trả lời", async ({ request }) => {
  const res = await request.post("/api/chat", {
    data: {
      message: "thế còn phở thì sao",
      history: [
        { role: "user", content: "ăn gì" },
        { role: "assistant", content: "Gợi ý cơm rang" },
      ],
    },
    headers: headers(),
  });
  expect(res.status()).toBe(200);
  expect((await res.json()).filters_used.q).toBe("pho");
});

test("không có quán khớp → nới điều kiện", async ({ request }) => {
  const res = await request.post("/api/chat", { data: { message: "phở dưới 5k trong 10m" }, headers: headers() });
  const body = await res.json();
  expect(body.relaxed).toBe(true);
  expect(body.suggestions.length).toBeGreaterThan(0);
});

test("input sai → 400 kèm thông báo tiếng Việt", async ({ request }) => {
  const res = await request.post("/api/chat", { data: { message: "" }, headers: headers() });
  expect(res.status()).toBe(400);
  expect((await res.json()).error).toMatch(/Thiếu câu hỏi/);
});

test("hỏi quá nhiều → 429", async ({ request }) => {
  const h = { "x-forwarded-for": "198.51.100.77" };
  let last = 0;
  for (let i = 0; i < 11; i++) {
    last = (await request.post("/api/chat", { data: { message: "ăn gì" }, headers: h })).status();
  }
  expect(last).toBe(429);
});
