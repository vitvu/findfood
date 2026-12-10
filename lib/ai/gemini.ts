import "server-only";
import type { ChatModel, ModelInput, ModelPick } from "./model";
import { buildCandidatesBlock, SYSTEM_PROMPT } from "./prompt";

// Đo 10/12/2026 với 40 quán thật: 3.5-flash-lite ~2,8 s, 3.1-flash-lite ~5,6 s, đều chọn đúng món.
// 3.5-flash ~15 s, 3.6-flash quá 20 s, 3.8-flash hay 503 → không dùng cho chat.
const DEFAULT_MODELS = ["gemini-3.5-flash-lite", "gemini-3.1-flash-lite"];
const TIMEOUT_MS = 8_000;
const API = "https://generativelanguage.googleapis.com/v1beta/models";

// Schema theo định dạng Gemini (OpenAPI subset, kiểu viết hoa)
const RESPONSE_SCHEMA = {
  type: "OBJECT",
  properties: {
    reply: { type: "STRING" },
    picks: {
      type: "ARRAY",
      minItems: 2,
      maxItems: 3,
      items: {
        type: "OBJECT",
        properties: { restaurant_id: { type: "STRING" }, reason: { type: "STRING" } },
        required: ["restaurant_id", "reason"],
      },
    },
  },
  required: ["reply", "picks"],
} as const;

interface GeminiResponse {
  candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] }; finishReason?: string }[];
  promptFeedback?: { blockReason?: string };
  error?: { message?: string };
}

function isOutput(x: unknown): x is { reply: string; picks: ModelPick[] } {
  if (typeof x !== "object" || x === null) return false;
  const o = x as Record<string, unknown>;
  return typeof o.reply === "string" && Array.isArray(o.picks) &&
    o.picks.every((p) => typeof p === "object" && p !== null &&
      typeof (p as ModelPick).restaurant_id === "string" && typeof (p as ModelPick).reason === "string");
}

/** ChatModel gọi Gemini qua REST (không cần SDK). Lỗi nào cũng ném ra để recommend() quay về gợi ý theo luật. */
/** Thử lần lượt từng model (GEMINI_MODEL="a,b" để đổi); model đầu lỗi/quá tải/chậm thì sang model sau. */
export function createGeminiModel(options: { apiKey?: string; model?: string; fetchImpl?: typeof fetch } = {}): ChatModel {
  const apiKey = options.apiKey ?? process.env.GEMINI_API_KEY ?? "";
  const models = (options.model ?? process.env.GEMINI_MODEL)?.split(",").map((m) => m.trim()).filter(Boolean) ?? DEFAULT_MODELS;
  const doFetch = options.fetchImpl ?? fetch;

  return {
    async pick(input: ModelInput) {
      const contents = [
        ...input.history.map((h) => ({ role: h.role === "assistant" ? "model" : "user", parts: [{ text: h.content }] })),
        { role: "user", parts: [{ text: `${buildCandidatesBlock(input.candidates, input.relaxed)}\n\nCâu hỏi: ${input.message}` }] },
      ];
      while (contents[0]?.role === "model") contents.shift();

      let lastErr: unknown;
      for (const model of models) {
        try {
          const res = await doFetch(`${API}/${model}:generateContent`, {
            method: "POST",
            headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
            signal: AbortSignal.timeout(TIMEOUT_MS),
            body: JSON.stringify({
              system_instruction: { parts: [{ text: SYSTEM_PROMPT }] },
              contents,
              generationConfig: {
                responseMimeType: "application/json", responseSchema: RESPONSE_SCHEMA,
                thinkingConfig: { thinkingLevel: "low" }, // chat cần nhanh
              },
            }),
          });
          const data = (await res.json()) as GeminiResponse;
          if (!res.ok) throw new Error(`Gemini ${res.status}: ${data.error?.message ?? "lỗi"}`);
          if (data.promptFeedback?.blockReason) throw new Error(`Gemini chặn: ${data.promptFeedback.blockReason}`);
          const text = (data.candidates?.[0]?.content?.parts ?? []).filter((p) => !p.thought).map((p) => p.text ?? "").join("");
          const parsed: unknown = JSON.parse(text);
          if (!isOutput(parsed)) throw new Error("Gemini trả JSON sai schema");
          return parsed;
        } catch (err) {
          lastErr = err;
          console.warn(`[chat] ${model} lỗi, thử model sau:`, err instanceof Error ? err.message : err);
        }
      }
      throw lastErr ?? new Error("Không có model Gemini nào");
    },
  };
}
