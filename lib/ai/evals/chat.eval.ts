// Eval chatbot với Claude THẬT — tốn tiền API, không chạy trong CI.
// Chạy: npm run eval:chat   (cần ANTHROPIC_API_KEY trong .env.local)
import { describe, it, expect, afterAll } from "vitest";
import { mkdirSync, writeFileSync } from "node:fs";
import { recommend } from "../recommend";
import { createClaudeModel } from "../claude";
import { createFixtureSource } from "../fixtures";
import type { ChatModel, ModelInput, ModelPick } from "../model";
import { EVAL_RESTAURANTS } from "./data";
import { EVAL_CASES } from "./cases";
import { grade, type Check, type EvalRun } from "./grade";

const hasKey = !!process.env.ANTHROPIC_API_KEY;
const source = createFixtureSource(EVAL_RESTAURANTS);
const results: { name: string; message: string; checks: Check[]; run: EvalRun }[] = [];

function recording(inner: ChatModel) {
  const state: { raw: { reply: string; picks: ModelPick[] } | null; error?: string; candidateIds: string[] } = {
    raw: null, candidateIds: [],
  };
  const model: ChatModel = {
    async pick(input: ModelInput) {
      state.candidateIds = input.candidates.map((c) => c.id);
      try {
        state.raw = await inner.pick(input);
        return state.raw;
      } catch (err) {
        state.error = err instanceof Error ? err.message : String(err);
        throw err;
      }
    },
  };
  return { model, state };
}

describe.skipIf(!hasKey)(`eval chatbot (${process.env.CHAT_MODEL ?? "claude-opus-5-5"})`, () => {
  const claude = hasKey ? createClaudeModel() : undefined;

  for (const c of EVAL_CASES) {
    it(c.name, async () => {
      const { model, state } = recording(claude!);
      const t0 = Date.now();
      const response = await recommend({ message: c.message }, { source, model });
      const run: EvalRun = { response, raw: state.raw, candidateIds: state.candidateIds, error: state.error, ms: Date.now() - t0 };
      const checks = grade(c, run);
      results.push({ name: c.name, message: c.message, checks, run });
      const failed = checks.filter((x) => !x.pass);
      expect(failed.map((f) => `${f.name}${f.detail ? ` (${f.detail})` : ""}`)).toEqual([]);
    });
  }

  afterAll(() => {
    if (!results.length) return;
    const names = [...new Set(results.flatMap((r) => r.checks.map((c) => c.name)))];
    console.log("\n=== Tổng kết eval ===");
    for (const n of names) {
      const rel = results.flatMap((r) => r.checks.filter((c) => c.name === n));
      console.log(`${n.padEnd(20)} ${rel.filter((c) => c.pass).length}/${rel.length}`);
    }
    const ok = results.filter((r) => r.checks.every((c) => c.pass)).length;
    const ms = results.map((r) => r.run.ms).sort((a, b) => a - b);
    console.log(`Câu đạt hết: ${ok}/${results.length} · độ trễ trung vị ${ms[Math.floor(ms.length / 2)]}ms`);
    mkdirSync("lib/ai/evals/results", { recursive: true });
    const file = `lib/ai/evals/results/${new Date().toISOString().replace(/[:.]/g, "-")}.json`;
    writeFileSync(file, JSON.stringify(results, null, 2));
    console.log(`Chi tiết: ${file}`);
  });
});
