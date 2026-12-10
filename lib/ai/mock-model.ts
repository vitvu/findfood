import type { ChatModel } from "./model";

/** Model giả, kết quả cố định: dùng cho E2E/CI (AI_MOCK=1), không gọi Claude. */
export const mockModel: ChatModel = {
  async pick({ candidates }) {
    return {
      reply: "[mock] Gợi ý cho bạn:",
      picks: candidates.slice(0, 3).map((c) => ({ restaurant_id: c.id, reason: `[mock] ${c.name}` })),
    };
  },
};
