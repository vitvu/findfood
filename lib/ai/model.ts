import type { RestaurantSummary } from "@/lib/types";
import type { ChatTurn } from "./types";

export interface ModelPick {
  restaurant_id: string;
  reason: string;
}

export interface ModelInput {
  message: string;
  history: ChatTurn[];
  candidates: RestaurantSummary[];
  relaxed: boolean;
}

/** Lớp trừu tượng để thay Claude bằng model giả trong test/E2E (luật cứng 5). */
export interface ChatModel {
  pick(input: ModelInput): Promise<{ reply: string; picks: ModelPick[] }>;
}
