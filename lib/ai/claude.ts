import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import type { ChatModel, ModelInput, ModelPick } from "./model";
import { buildCandidatesBlock, OUTPUT_SCHEMA, SYSTEM_PROMPT } from "./prompt";

const DEFAULT_MODEL = "claude-opus-5-5";

interface ModelOutput {
  reply: string;
  picks: ModelPick[];
}

function isModelOutput(x: unknown): x is ModelOutput {
  if (typeof x !== "object" || x === null) return false;
  const o = x as Record<string, unknown>;
  return (
    typeof o.reply === "string" &&
    Array.isArray(o.picks) &&
    o.picks.every(
      (p) =>
        typeof p === "object" && p !== null &&
        typeof (p as ModelPick).restaurant_id === "string" &&
        typeof (p as ModelPick).reason === "string",
    )
  );
}

/** ChatModel gọi Claude. Lỗi nào cũng ném ra để recommend() quay về gợi ý theo luật. */
export function createClaudeModel(options: { client?: Anthropic; model?: string } = {}): ChatModel {
  const client = options.client ?? new Anthropic({ timeout: 20_000, maxRetries: 1 });
  const model = options.model ?? process.env.CHAT_MODEL ?? DEFAULT_MODEL;

  return {
    async pick(input: ModelInput) {
      const messages: Anthropic.Beta.BetaMessageParam[] = [
        ...input.history.map((h) => ({ role: h.role, content: h.content })),
        {
          role: "user",
          content: `${buildCandidatesBlock(input.candidates, input.relaxed)}\n\nCâu hỏi: ${input.message}`,
        },
      ];
      // API yêu cầu lượt đầu là user: bỏ các lượt assistant đứng đầu lịch sử.
      while (messages[0]?.role === "assistant") messages.shift();

      const response = await client.beta.messages.create({
        model,
        max_tokens: 2000,
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default",
        system: [{ type: "text", text: SYSTEM_PROMPT, cache_control: { type: "ephemeral" } }],
        output_config: {
          effort: "low",
          format: { type: "json_schema", schema: OUTPUT_SCHEMA },
        },
        messages,
      });

      if (response.stop_reason === "refusal") throw new Error("model từ chối trả lời");
      if (response.stop_reason === "max_tokens") throw new Error("model trả lời bị cắt");

      const text = response.content
        .map((b) => (b.type === "text" ? b.text : ""))
        .join("");
      const parsed: unknown = JSON.parse(text);
      if (!isModelOutput(parsed)) throw new Error("model trả JSON sai schema");
      return parsed;
    },
  };
}
