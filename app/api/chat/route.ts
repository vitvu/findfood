import { recommend } from "@/lib/ai/recommend";
import { parseChatRequest } from "@/lib/ai/validate-request";
import { allowRequest } from "@/lib/ai/rate-limit";
import { mockSource } from "@/lib/ai/fixtures";
import type { RestaurantSource } from "@/lib/ai/data";
import { selectModel } from "@/lib/ai/select-model";

// TODO(C): khi B push lib/queries.ts + lib/restaurants.ts, đổi thành:
//   const source: RestaurantSource = async (f) => filterRestaurants(await fetchRestaurants(), f);
// Hiện tạm dùng dữ liệu giả để A nối UI.
const source: RestaurantSource = mockSource;
const model = selectModel();

/** Kiểm tra sống (Playwright/CI chờ endpoint này). Không lộ key, chỉ báo chế độ. */
export function GET() {
  const mode = process.env.AI_MOCK === "1" ? "mock" : model ? "claude" : "rules";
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
