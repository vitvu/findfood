import { describe, expect, it, vi } from "vitest";
import { createGeminiModel } from "@/lib/ai/gemini";
import { selectModel } from "@/lib/ai/select-model";
import { MOCK_RESTAURANTS } from "@/lib/ai/fixtures";

const input = { message: "cà phê ngồi học", history: [], candidates: MOCK_RESTAURANTS.slice(0, 2), relaxed: false };
const reply = (body: unknown, ok = true, status = 200) =>
  vi.fn(async () => ({ ok, status, json: async () => body }) as Response);

describe("createGeminiModel", () => {
  it("gửi key qua header, system prompt + danh sách quán, đọc JSON trả về", async () => {
    const out = { reply: "Có 1 quán hợp nè", picks: [{ restaurant_id: MOCK_RESTAURANTS[1].id, reason: "Có wifi" }] };
    const f = reply({ candidates: [{ content: { parts: [{ text: JSON.stringify(out) }] } }] });
    const res = await createGeminiModel({ apiKey: "k", model: "m", fetchImpl: f }).pick(input);
    expect(res).toEqual(out);
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toContain("/models/m:generateContent");
    expect((init.headers as Record<string, string>)["x-goog-api-key"]).toBe("k");
    const body = JSON.parse(init.body as string);
    expect(body.system_instruction.parts[0].text).toContain("Hôm nay ăn gì");
    expect(body.contents.at(-1).parts[0].text).toContain(MOCK_RESTAURANTS[1].id);
    expect(body.generationConfig.responseMimeType).toBe("application/json");
  });

  it("bỏ qua phần 'thought', lịch sử assistant đổi thành role model", async () => {
    const f = reply({ candidates: [{ content: { parts: [{ text: "nghĩ...", thought: true }, { text: '{"reply":"ok","picks":[]}' }] } }] });
    const res = await createGeminiModel({ apiKey: "k", fetchImpl: f }).pick({
      ...input, history: [{ role: "user", content: "hi" }, { role: "assistant", content: "chào" }],
    });
    expect(res.reply).toBe("ok");
    const body = JSON.parse((f.mock.calls[0] as unknown as [string, RequestInit])[1].body as string);
    expect(body.contents.map((c: { role: string }) => c.role)).toEqual(["user", "model", "user"]);
  });

  it("lỗi HTTP hoặc JSON sai schema → ném lỗi (để quay về gợi ý theo luật)", async () => {
    await expect(createGeminiModel({ apiKey: "k", fetchImpl: reply({ error: { message: "bad key" } }, false, 403) }).pick(input))
      .rejects.toThrow(/403/);
    await expect(createGeminiModel({ apiKey: "k", fetchImpl: reply({ candidates: [{ content: { parts: [{ text: '{"x":1}' }] } }] }) }).pick(input))
      .rejects.toThrow(/schema/);
  });
});

describe("chuyển model khi lỗi", () => {
  it("model đầu 503 → thử model sau", async () => {
    const ok = { candidates: [{ content: { parts: [{ text: '{"reply":"ok","picks":[]}' }] } }] };
    const f = vi.fn()
      .mockResolvedValueOnce({ ok: false, status: 503, json: async () => ({ error: { message: "high demand" } }) })
      .mockResolvedValueOnce({ ok: true, status: 200, json: async () => ok });
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const res = await createGeminiModel({ apiKey: "k", model: "a,b", fetchImpl: f as unknown as typeof fetch }).pick(input);
    expect(res.reply).toBe("ok");
    expect(f.mock.calls.map((c) => String(c[0]))).toEqual([expect.stringContaining("/a:"), expect.stringContaining("/b:")]);
  });
});

describe("selectModel với Gemini", () => {
  it("có GEMINI_API_KEY → có model; AI_MOCK vẫn được ưu tiên", () => {
    expect(selectModel({ GEMINI_API_KEY: "k" })).toBeDefined();
    expect(selectModel({ GEMINI_API_KEY: "k", AI_MOCK: "1" })).not.toBeUndefined();
  });
});
