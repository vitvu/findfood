# CLAUDE.md — "Hôm nay ăn gì?" (findfood)

Tài liệu này là luật chung cho cả 3 người và 3 agent Claude (A, B, C). Đọc hết trước khi code. Nếu mâu thuẫn với yêu cầu trong chat, hỏi người dùng trước khi làm.

## Sản phẩm
Review quán ăn trong bán kính ~1km quanh Greenwich Hà Nội (Golden Park, 2 Phạm Văn Bạch, Cầu Giấy) và chatbot gợi ý "Hôm nay ăn gì?".
Khác Google Maps ở chỗ: điểm Google đặt cạnh điểm sinh viên, giá thực tế/suất, hỏi bằng câu tự nhiên, tag sinh viên (ổ cắm, wifi, ngồi học, ăn nhanh, ship tới trường).

## Stack
Next.js (App Router, TypeScript) · Tailwind · Supabase · Claude API · Vitest · Playwright · GitHub Actions · Vercel.
Không dùng Postman. Không thêm thư viện lớn khi chưa báo nhóm.

## Phân vai và quyền sở hữu thư mục
Mỗi agent chỉ sửa thư mục của vai mình. Cần đổi file của vai khác thì nhắn người phụ trách hoặc mở PR nhỏ và gắn tag họ review.

| Vai | Phụ trách | Sở hữu |
|---|---|---|
| A — Design & Frontend | Stitch, design tokens, các trang UI | `app/(pages)`, `components/`, `tailwind.config.*`, `DESIGN.md`, `.claude/skills/create-component` |
| B — Dữ liệu & Backend | Schema, script Places/Form, API lọc/review, unit + API test | `supabase/`, `scripts/`, `lib/restaurants.ts`, `lib/validation.ts`, `lib/queries.ts`, `lib/types.ts`, `lib/supabase/`, `app/api/restaurants`, `app/api/reviews`, `tests/unit/` |
| C — AI & DevOps | Repo, CLAUDE.md, MCP, chatbot, E2E, CI, deploy | `lib/ai/`, `app/api/chat/`, `tests/e2e/`, `.github/`, `.mcp.json`, `.claude/skills/*` (trừ create-component), `README.md`, `CLAUDE.md` |

File dùng chung (`package.json`, `.env.example`, `tsconfig.json`): sửa nhỏ và rõ ràng, nói trong PR, không refactor.

## Hợp đồng giữa các vai (không tự ý đổi)
- **Kiểu dữ liệu:** `lib/types.ts` là nguồn duy nhất (`Restaurant`, `RestaurantSummary`, `Review`, `RestaurantFilters`). A và C import từ đây, không tự định nghĩa lại.
- **Schema DB:** `supabase/schema.sql`. Bảng `restaurants`, `reviews` (`source`: `google` | `student`), `tags`, `restaurant_tags`. Đổi schema = B sửa file + báo A, C trong PR.
- **API:**
  - `GET /api/restaurants?maxPrice&maxDistance&q&tags&openNow` → `{ count, restaurants: RestaurantSummary[] }`
  - `GET /api/restaurants/[id]` → `RestaurantSummary` kèm `reviews` và `tags`
  - `POST /api/reviews` body `{ restaurant_id, rating 1-5, comment?, price_paid? (VND), author_name? }` → 201 + review
  - `POST /api/chat` (C) → danh sách 2–3 quán kèm lý do và giá
  Đổi shape response là thay đổi phá vỡ: sửa README và báo cả nhóm trước khi merge.
- **Đơn vị:** giá bằng VND (số nguyên), khoảng cách bằng mét, giờ theo Asia/Ho_Chi_Minh, tag dùng `slug` (`o-cam`, `wifi`, `ngoi-hoc`, `an-nhanh`, `ship-truong`).
- **Tọa độ trường:** hằng `SCHOOL` trong `lib/restaurants.ts`. Mọi nơi dùng khoảng cách lấy từ đây.

## Luật cứng
1. Key và secret chỉ ở `.env.local`, không commit, không in ra log. `SUPABASE_SERVICE_ROLE_KEY` chỉ dùng trong `scripts/` và code server, không bao giờ import vào code chạy ở trình duyệt.
2. UI dùng design tokens từ `tailwind.config` / `DESIGN.md`, không hard-code màu hay cỡ chữ.
3. Chatbot chỉ gợi ý quán có trong DB và luôn kèm giá. Không bịa quán, không bịa giá. Chưa có giá thì nói "chưa có giá thực tế".
4. Dữ liệu Google ghi nguồn "Google Maps". Không scrape Foody, ShopeeFood, Google Maps.
5. Test E2E mock AI, không gọi Claude API thật trong CI.
6. Không xoá hay ghi đè dữ liệu trong Supabase của người khác mà chưa hỏi.

## Git flow
- Không commit thẳng vào `main`. Mỗi việc một branch: `feat/<tên-ngắn>`, `fix/<tên-ngắn>`, `test/<tên-ngắn>`, kèm vai nếu cần (ví dụ `feat/b-filter-api`).
- Commit theo dạng `feat: ...`, `fix: ...`, `test: ...`, `docs: ...`, `chore: ...`. Một commit làm một việc.
- Mở Pull Request vào `main`, mô tả ngắn: làm gì, cách test, có đổi hợp đồng không. Ít nhất 1 người khác review rồi mới merge.
- Trước khi bắt đầu việc mới: `git pull --rebase origin main`. Nếu conflict ở file của vai khác, dừng lại và hỏi, không tự chọn bên.
- CI (lint, type-check, Vitest, Playwright) phải xanh trước khi merge.

## TDD
Thêm logic: viết test fail trước, rồi code cho pass, rồi dọn. Logic thuần (điểm TB, giá TB, bộ lọc, validate) phải có unit test ở `tests/unit/`. Luồng người dùng chính có E2E: lọc → xem quán → viết review → chat.

## Lệnh thường dùng
```bash
npm install
npm run dev
npm test               # Vitest
npx tsc --noEmit       # kiểm tra kiểu
npm run seed:places    # B: nạp quán từ Google Places
npm run import:form -- file.csv   # B: import review từ Google Form
```

## Skills (`.claude/skills/`)
`add-feature`, `create-component`, `write-test`, `seed-data`, `chatbot-prompt`. Dùng skill tương ứng khi làm đúng loại việc đó, và cập nhật skill nếu quy ước đổi.

## MCP (`.mcp.json`)
Supabase, GitHub, Playwright, Context7. Dùng Context7 để tra tài liệu thư viện trước khi viết code dùng Next.js, Supabase, Tailwind, Playwright, Claude API.

## Cách agent phối hợp
- Bắt đầu phiên: đọc file này, `README.md`, `lib/types.ts`, rồi `git log -10`.
- Làm đúng phần việc của vai mình. Thấy lỗi ở phần của vai khác: ghi lại (issue hoặc ghi chú trong PR), không tự sửa lan sang.
- Cần một API hay field chưa có: đề xuất shape cụ thể cho chủ sở hữu, đợi họ xác nhận, rồi mới dựa vào nó. Trong lúc chờ, dùng dữ liệu giả cùng shape với `lib/types.ts`.
- Kết thúc phiên: nói rõ đã làm gì, chưa làm gì, test nào đã chạy, và có đổi hợp đồng không.
- Báo cáo trung thực: test fail thì nói fail, bước nào bỏ qua thì nói bỏ qua.

## Phong cách code
- TypeScript strict, không dùng `any` trừ khi dữ liệu ngoài chưa có kiểu (ghi chú lý do).
- Tên file và biến tiếng Anh, text hiển thị cho người dùng bằng tiếng Việt.
- Component nhỏ, một việc. Logic tính toán đặt trong `lib/`, không để trong component.
- Bám phong cách file xung quanh. Không đổi format cả file khi chỉ sửa vài dòng.
