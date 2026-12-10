# Hôm nay ăn gì? — Review quán ăn quanh Greenwich Hà Nội

Đồ án môn vibe code, nhóm 3 người. Ứng dụng review quán ăn trong bán kính ~1km quanh Greenwich Hà Nội (Golden Park, 2 Phạm Văn Bạch, Cầu Giấy), kèm chatbot gợi ý "Hôm nay ăn gì?".

> Google Maps cho bạn biết quán nào ngon. App chúng tôi cho bạn biết hôm nay, với 30k và 20 phút nghỉ trưa, nên ăn ở đâu.

## Khác biệt so với Google Maps
- Điểm Google đặt cạnh điểm của sinh viên Greenwich.
- Giá thực tế/suất do sinh viên nhập.
- Hỏi bằng câu tự nhiên: "Còn 25k, 4 đứa, cần chỗ ngồi học".
- Tag riêng cho sinh viên: ổ cắm, wifi, ngồi học được, ăn nhanh <15 phút, ship tới trường.

## Chức năng
- **Cốt lõi:** danh sách quán, lọc (ngân sách/món/khoảng cách/đang mở), chi tiết quán, viết review (sao, nhận xét, giá đã trả), chatbot gợi ý theo ngân sách/khẩu vị/số người.
- **Nâng cao:** AI tóm tắt review 1 câu, vòng quay random quán, tag sinh viên.

## Stack
Next.js, Tailwind, Supabase, Claude API, Vitest, Playwright, GitHub Actions, deploy Vercel.

## Cấu trúc thư mục
```
app/                 Trang UI và API routes (app/api/...)
components/          Component UI (dùng design tokens)
lib/                 Logic dùng chung (restaurants.ts, validation.ts, queries.ts, types.ts)
lib/supabase/        Client Supabase
lib/ai/              Chatbot / Claude API
scripts/             seed-places.ts, import-form-reviews.ts
supabase/schema.sql  Schema database
tests/unit/          Unit test (Vitest)
tests/e2e/           E2E (Playwright)
```
Hiện đã có: `lib/`, `lib/supabase/`, `app/api/`, `scripts/`, `supabase/`, `tests/unit/` (phần backend). Các phần còn lại do các thành viên khác bổ sung.

## Cài đặt
```bash
npm install
cp .env.example .env.local   # điền các biến bên dưới
```

| Biến | Dùng cho |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | App và API |
| `SUPABASE_SERVICE_ROLE_KEY` | Chỉ script seed/import (không commit, không đưa lên client) |
| `GOOGLE_PLACES_API_KEY` | Script seed Places |

Key luôn nằm trong `.env.local`, không commit.

### Database
1. Tạo project Supabase.
2. Chạy [supabase/schema.sql](supabase/schema.sql) trong SQL editor.
3. Nạp dữ liệu quán và review Google:
   ```bash
   npm run seed:places
   ```
4. Import review sinh viên từ Google Form (CSV: Tên quán, Số sao, Nhận xét, Giá đã trả, Tên):
   ```bash
   npm run import:form -- path/to/form.csv
   ```

## Chạy và test
```bash
npm run dev     # chạy local
npm test        # unit test (Vitest)
```

## API
| Method | Đường dẫn | Mô tả |
|---|---|---|
| GET | `/api/restaurants` | Danh sách quán, sắp xếp theo khoảng cách. Query: `maxPrice`, `maxDistance` (mét), `q`, `tags` (ngăn cách bằng dấu phẩy), `openNow=true` |
| GET | `/api/restaurants/[id]` | Chi tiết quán: điểm Google, điểm sinh viên, giá TB, review, tag |
| POST | `/api/reviews` | Gửi review sinh viên: `restaurant_id`, `rating` (1–5), `comment?`, `price_paid?` (VND), `author_name?` |

Ví dụ: `/api/restaurants?maxPrice=30000&maxDistance=800&tags=wifi,o-cam&openNow=true`

Lưu ý: quán chưa có giá sinh viên nhập vẫn hiện khi lọc theo ngân sách (chưa biết giá, chưa loại).

## Nguồn dữ liệu
- Google Places API (Nearby Search): thông tin quán, rating, tối đa 5 review/quán. Hiển thị nguồn "Google Maps".
- Google Form gửi sinh viên Greenwich: review và giá thực tế.
- Review người dùng viết trong app.
- Được thu thập dữ liệu công khai từ Google Maps/Foody/ShopeeFood bằng trình duyệt (quyết định của trưởng nhóm, chỉ cho đồ án): quy mô nhỏ (quán trong ~1km), chạy chậm có nghỉ giữa các trang, chỉ lấy thông tin quán + điểm + giá + nội dung review, không lấy ảnh đại diện hay thông tin cá nhân người review (tên hiển thị rút gọn), luôn ghi nguồn theo từng bản ghi.

## Quy ước làm việc
- Branch + Pull Request, commit theo dạng `feat:`, `fix:`, `test:`.
- Viết test trước (TDD) khi thêm logic.
- UI dùng design tokens, không hard-code màu.
- Chatbot chỉ gợi ý quán có trong DB và luôn kèm giá.

## Phân công
| Vai | Phụ trách |
|---|---|
| A | Design & Frontend: Stitch, design tokens, các trang UI |
| B | Dữ liệu & Backend: schema, script Places, Google Form, API, unit + API test |
| C | AI & DevOps: repo, CLAUDE.md, MCP, skills, chatbot, E2E, CI, deploy |
