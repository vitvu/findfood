import type { ChatRequest, ChatTurn } from "./types";

export const MAX_MESSAGE_LENGTH = 500;
const MAX_HISTORY = 6;

/** Kiểm tra body /api/chat. Trả { ok, value } hoặc { ok: false, error } (tiếng Việt). */
export function parseChatRequest(
  body: unknown,
): { ok: true; value: ChatRequest } | { ok: false; error: string } {
  if (typeof body !== "object" || body === null) return { ok: false, error: "Body phải là JSON" };
  const { message, history } = body as Record<string, unknown>;
  if (typeof message !== "string" || !message.trim()) {
    return { ok: false, error: "Thiếu câu hỏi (message)" };
  }
  if (message.length > MAX_MESSAGE_LENGTH) {
    return { ok: false, error: `Câu hỏi tối đa ${MAX_MESSAGE_LENGTH} ký tự` };
  }
  const turns: ChatTurn[] = Array.isArray(history)
    ? history
        .filter(
          (h): h is ChatTurn =>
            typeof h === "object" && h !== null &&
            (h.role === "user" || h.role === "assistant") &&
            typeof h.content === "string",
        )
        .slice(-MAX_HISTORY)
        .map((h) => ({ role: h.role, content: h.content.slice(0, MAX_MESSAGE_LENGTH) }))
    : [];
  return { ok: true, value: { message: message.trim(), history: turns } };
}
