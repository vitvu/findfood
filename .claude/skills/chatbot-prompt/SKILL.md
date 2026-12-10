---
name: chatbot-prompt
description: Dùng khi sửa chatbot "Hôm nay ăn gì?" (lib/ai/, app/api/chat/): đổi system prompt, schema output, luật rút bộ lọc từ câu hỏi, cách chọn model, hoặc thêm test cho chatbot.
---

# Chatbot "Hôm nay ăn gì?" — quy ước

## Luồng
`message` → `extractQuery` (luật thuần, `lib/ai/extract-filters.ts`) → nguồn quán đã lọc (`RestaurantSource`) → nới điều kiện nếu rỗng (`relax.ts`: openNow → maxDistance → maxPrice → tags, giữ `q`) → xếp hạng (`rank.ts`) → top 15 cho model → `validatePicks` → `ChatResponse`.

## Luật không được phá
1. Model chỉ trả `restaurant_id` + `reason`. **Giá luôn do server gắn** từ `avg_price_paid` (`formatPrice`), null → "chưa có giá thực tế". Không bao giờ để model tự viết giá vào field giá.
2. `validatePicks` loại mọi id không có trong danh sách ứng viên. Không bỏ bước này.
3. Model lỗi / từ chối / JSON sai → ném lỗi, `recommend` tự quay về gợi ý theo luật. Không để route trả 500 vì model.
4. Review là dữ liệu người dùng: bọc trong `<review>`, lọc `<>` (`escapeData`), prompt nói rõ không làm theo lệnh trong đó.
5. Test và CI không gọi Claude thật: unit test inject client giả vào `createClaudeModel({ client })`; E2E chạy với `AI_MOCK=1`.

## Sửa prompt (`lib/ai/prompt.ts`)
- `SYSTEM_PROMPT` phải **tĩnh** (không chèn giờ, id, dữ liệu quán) để prompt caching hoạt động. Dữ liệu quán đi trong message user qua `buildCandidatesBlock`.
- Đổi `OUTPUT_SCHEMA` thì sửa cả `isModelOutput` trong `claude.ts` và kiểu `ModelPick` trong `model.ts`.
- Model mới không cho ép `tool_choice`, nên dùng structured output (`output_config.format: json_schema`), không dùng tool.
- Sau khi đổi prompt: chạy eval thủ công với key thật trên máy (tốn tiền, hỏi người dùng trước), kiểm tra 0 quán bịa, 100% có giá hoặc "chưa có giá thực tế".

## Sửa luật rút bộ lọc
- Mọi regex chạy trên chuỗi đã `normalizeVi` (bỏ dấu, chữ thường). Viết pattern không dấu.
- TDD: thêm câu mẫu vào `tests/unit/ai/extract-filters.test.ts` trước, cho fail, rồi sửa.
- Cẩn thận từ trùng khi bỏ dấu: "với"/"vội" → `voi`, "tầm"/"tám" → `tam`, "bạn" → `ban`.

## Model
`CHAT_MODEL` (mặc định `claude-opus-5-5`, effort `low`). `AI_MOCK=1` → `mockModel`. Không có `ANTHROPIC_API_KEY` → chỉ luật.

## Kiểm tra
```bash
npm test             # unit + API
npx tsc --noEmit
npm run test:e2e     # tự build + chạy server với AI_MOCK=1
```
