import { recommend } from "@/lib/ai/recommend";
import { parseChatRequest } from "@/lib/ai/validate-request";
import { allowRequest } from "@/lib/ai/rate-limit";
import { mockSource } from "@/lib/ai/fixtures";
import type { RestaurantSource } from "@/lib/ai/data";
import { selectModel } from "@/lib/ai/select-model";
import { fetchRestaurants } from "@/lib/queries";
import { filterRestaurants } from "@/lib/restaurants";

// Dữ liệu thật từ Supabase qua hàm của B; AI_MOCK=1 (CI/E2E) dùng dữ liệu giả.
const source: RestaurantSource =
  process.env.AI_MOCK === "1" ? mockSource : async (f) => filterRestaurants(await fetchRestaurants(), f);
const model = selectModel();

/** Kiểm tra sống (Playwright/CI chờ endpoint này). Không lộ key, chỉ báo chế độ. */
export function GET() {
  const mode = process.env.AI_MOCK === "1" ? "mock" : !model ? "rules" : process.env.ANTHROPIC_API_KEY ? "claude" : "gemini";
  return Response.json({ status: "ok", mode });
}

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (!allowRequest(ip)) {
    return Response.json({ error: "Bạn hỏi nhanh quá, thử lại sau ít giây nhé" }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Body phải là JSON" }, { status: 400 });
  }

  const parsed = parseChatRequest(body);
  if (!parsed.ok) return Response.json({ error: parsed.error }, { status: 400 });

  try {
    const result = await recommend(parsed.value, { source, model });
    return Response.json(result);
  } catch (err) {
    console.error("[chat] lỗi:", err instanceof Error ? err.message : err);
    return Response.json({ error: "Chatbot đang lỗi, thử lại sau nhé" }, { status: 500 });
  }
}
