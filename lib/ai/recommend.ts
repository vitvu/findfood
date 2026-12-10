import type { RestaurantFilters, RestaurantSummary } from "@/lib/types";
import type { ChatRequest, ChatResponse, ChatSuggestion } from "./types";
import type { ChatModel, ModelPick } from "./model";
import type { RestaurantSource } from "./data";
import { extractQuery } from "./extract-filters";
import { relaxSteps } from "./relax";
import { rankRestaurants, ruleReason } from "./rank";
import { formatPrice } from "./format";

const MAX_SUGGESTIONS = 3;
const MAX_CANDIDATES = 15;

export interface RecommendDeps {
  source: RestaurantSource;
  model?: ChatModel;
}

function toSuggestion(r: RestaurantSummary, reason: string): ChatSuggestion {
  return {
    restaurant_id: r.id,
    name: r.name,
    reason,
    avg_price_paid: r.avg_price_paid, // luôn từ DB
    price_text: formatPrice(r.avg_price_paid),
    distance_m: r.distance_m,
    student_rating: r.student_rating,
    google_rating: r.google_rating,
  };
}

/** Giữ pick có id thuộc danh sách ứng viên, bỏ trùng, tối đa 3. Chống bịa quán. */
export function validatePicks(picks: ModelPick[], candidates: RestaurantSummary[]): ChatSuggestion[] {
  const byId = new Map(candidates.map((c) => [c.id, c]));
  const seen = new Set<string>();
  const out: ChatSuggestion[] = [];
  for (const p of picks) {
    const r = byId.get(p.restaurant_id);
    if (!r || seen.has(r.id)) continue;
    seen.add(r.id);
    out.push(toSuggestion(r, p.reason.trim().slice(0, 300)));
    if (out.length === MAX_SUGGESTIONS) break;
  }
  return out;
}

async function findCandidates(source: RestaurantSource, filters: RestaurantFilters) {
  const steps = relaxSteps(filters);
  for (let i = 0; i < steps.length; i++) {
    const list = await source(steps[i]);
    if (list.length) return { list, used: steps[i], relaxed: i > 0 };
  }
  return { list: [] as RestaurantSummary[], used: filters, relaxed: false };
}

export async function recommend(req: ChatRequest, deps: RecommendDeps): Promise<ChatResponse> {
  const { filters } = extractQuery(req.message);
  const { list, used, relaxed } = await findCandidates(deps.source, filters);

  if (!list.length) {
    return {
      reply: "Mình không tìm thấy quán nào phù hợp trong dữ liệu. Thử đổi món hoặc nới ngân sách nhé.",
      suggestions: [],
      filters_used: filters,
      relaxed: false,
    };
  }

  const candidates = rankRestaurants(list).slice(0, MAX_CANDIDATES);
  const relaxNote = relaxed ? "Không có quán khớp đúng yêu cầu nên mình đã nới bớt điều kiện. " : "";

  if (deps.model) {
    try {
      const out = await deps.model.pick({
        message: req.message,
        history: req.history ?? [],
        candidates,
        relaxed,
      });
      const suggestions = validatePicks(out.picks, candidates);
      // picks rỗng là model cố ý không gợi ý (vd. câu ngoài lề): giữ nguyên.
      // Chỉ quay về luật khi model chọn quán nhưng không quán nào hợp lệ.
      if (out.picks.length === 0) {
        return { reply: out.reply, suggestions: [], filters_used: used, relaxed: false };
      }
      if (suggestions.length) {
        return { reply: relaxNote + out.reply, suggestions, filters_used: used, relaxed };
      }
    } catch (err) {
      console.error("[chat] model lỗi, dùng gợi ý theo luật:", err instanceof Error ? err.message : err);
    }
  }

  return {
    reply: relaxNote + "Mấy quán này hợp với bạn nè:",
    suggestions: candidates.slice(0, MAX_SUGGESTIONS).map((r) => toSuggestion(r, ruleReason(r, used))),
    filters_used: used,
    relaxed,
  };
}
