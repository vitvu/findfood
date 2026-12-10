---
name: chatbot-prompt
description: Viết và sửa prompt + logic chatbot "Hôm nay ăn gì?" dùng Claude API, chỉ gợi ý quán có trong DB kèm giá. Dùng khi làm lib/ai/ hoặc app/api/chat/. (Khung — vai C hoàn thiện.)
---

# Chatbot (vai C hoàn thiện)

- Lấy dữ liệu: `fetchRestaurants()` (`lib/queries.ts`) → `filterRestaurants()` (`lib/restaurants.ts`). Không truy vấn Supabase theo cách riêng.
- Chỉ đưa cho Claude danh sách đã lọc (tên, `avg_price_paid`, `student_rating`, `google_rating`, `distance_m`, `open_now`, tag, vài review).
- Trả 2–3 quán, mỗi quán kèm lý do và giá. `avg_price_paid = null` → nói "chưa có giá thực tế", không đoán.
- Không gợi ý quán không có trong danh sách. `price_level` Google không phải tiền.
- E2E và CI mock Claude API, không gọi thật.

TODO (C): system prompt, cách rút ngân sách/số người/tag từ câu hỏi, format response của `POST /api/chat`.
