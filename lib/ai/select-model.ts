import type { ChatModel } from "./model";
import { mockModel } from "./mock-model";
import { createClaudeModel } from "./claude";

/** AI_MOCK=1 → model giả · có ANTHROPIC_API_KEY → Claude · không có → chỉ gợi ý theo luật. */
export function selectModel(
  env: Record<string, string | undefined> = process.env,
): ChatModel | undefined {
  if (env.AI_MOCK === "1") return mockModel;
  if (env.ANTHROPIC_API_KEY) return createClaudeModel();
  return undefined;
}
