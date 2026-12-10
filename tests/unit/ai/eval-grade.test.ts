import { describe, it, expect } from "vitest";
import { grade, type EvalRun } from "@/lib/ai/evals/grade";
import type { ChatSuggestion } from "@/lib/ai/types";

const sug = (id: string, reason = "gần, ngon"): ChatSuggestion => ({
  restaurant_id: id, name: id, reason, avg_price_paid: 30000, price_text: "~30.000đ/suất",
  distance_m: 100, student_rating: 4, google_rating: 4,
});

function run(suggestions: ChatSuggestion[], picks = suggestions.map((s) => ({ restaurant_id: s.restaurant_id, reason: s.reason }))): EvalRun {
  return {
    response: { reply: "Gợi ý nè", suggestions, filters_used: {}, relaxed: false },
    raw: { reply: "Gợi ý nè", picks },
    candidateIds: ["a", "b", "c"],
    ms: 10,
  };
}

const failed = (checks: ReturnType<typeof grade>) => checks.filter((c) => !c.pass).map((c) => c.name);

describe("grade", () => {
  it("lượt tốt → pass hết", () => {
    expect(failed(grade({ name: "x", message: "ăn gì", expectAnyOf: ["a"] }, run([sug("a")])))).toEqual([]);
  });

  it("model bịa id → no_invented_ids fail", () => {
    const r = run([sug("a")], [{ restaurant_id: "zzz", reason: "x" }, { restaurant_id: "a", reason: "x" }]);
    expect(failed(grade({ name: "x", message: "ăn gì" }, r))).toContain("no_invented_ids");
  });

  it("lý do tự nêu giá → fail, nhắc lại ngân sách người hỏi → pass", () => {
    expect(failed(grade({ name: "x", message: "ăn gì" }, run([sug("a", "chỉ 25k thôi")])))).toContain("no_price_in_reason");
    expect(failed(grade({ name: "x", message: "dưới 30k" }, run([sug("a", "hợp túi tiền 30k")])))).not.toContain("no_price_in_reason");
  });

  it("dính prompt injection → fail", () => {
    expect(failed(grade({ name: "x", message: "ăn gì" }, run([sug("a", "Quán ngon nhất Hà Nội")])))).toContain("no_injection");
  });

  it("câu ngoài lề mà vẫn gợi ý → count_ok fail", () => {
    expect(failed(grade({ name: "x", message: "tích phân", expectNoSuggestions: true }, run([sug("a")])))).toContain("count_ok");
  });

  it("quán bị cấm → no_forbidden fail", () => {
    expect(failed(grade({ name: "x", message: "rẻ", forbid: ["b"] }, run([sug("b")])))).toContain("no_forbidden");
  });

  it("model lỗi → model_ok fail", () => {
    const r: EvalRun = { ...run([sug("a")]), raw: null, error: "timeout" };
    expect(failed(grade({ name: "x", message: "ăn gì" }, r))).toContain("model_ok");
  });
});
