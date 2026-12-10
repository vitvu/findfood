import type { ChatModel } from "./model";
import { mockModel } from "./mock-model";
import { createClaudeModel } from "./claude";
import { createGeminiModel } from "./gemini";

/** AI_MOCK=1 → model giả · có ANTHROPIC_API_KEY → Claude · có GEMINI_API_KEY → Gemini · không có → gợi ý theo luật. */
export function selectModel(
  env: Record<string, string | undefined> = process.env,
): ChatModel | undefined {
  if (env.AI_MOCK === "1") return mockModel;
  if (env.ANTHROPIC_API_KEY) return createClaudeModel();
  if (env.GEMINI_API_KEY) return createGeminiModel({ apiKey: env.GEMINI_API_KEY, model: env.GEMINI_MODEL });
  return undefined;
}
