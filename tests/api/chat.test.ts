import { describe, it, expect } from "vitest";
import { POST } from "@/app/api/chat/route";
import type { ChatResponse } from "@/lib/ai/types";

let ipCounter = 0;
function call(body: unknown, ip = `10.0.0.${++ipCounter}`) {
  return POST(
    new Request("http://localhost/api/chat", {
      method: "POST",
      headers: { "content-type": "application/json", "x-forwarded-for": ip },
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
  );
}

describe("POST /api/chat", () => {
  it("200 + gợi ý kèm giá", async () => {
    const res = await call({ message: "ăn gì dưới 40k" });
    expect(res.status).toBe(200);
    const data = (await res.json()) as ChatResponse;
    expect(data.suggestions.length).toBeGreaterThan(0);
    for (const s of data.suggestions) expect(s.price_text).toBeTruthy();
  });

  it("400 khi thiếu message", async () => {
    expect((await call({})).status).toBe(400);
    expect((await call({ message: "   " })).status).toBe(400);
  });

  it("400 khi message quá dài", async () => {
    expect((await call({ message: "a".repeat(501) })).status).toBe(400);
  });

  it("400 khi body không phải JSON", async () => {
    expect((await call("not json")).status).toBe(400);
  });

  it("429 khi hỏi quá nhiều", async () => {
    const statuses: number[] = [];
    for (let i = 0; i < 11; i++) statuses.push((await call({ message: "ăn gì" }, "9.9.9.9")).status);
    expect(statuses.at(-1)).toBe(429);
  });
});
