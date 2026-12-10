# CLAUDE.md — "Hôm nay ăn gì?" (findfood)

Đây là MỘT file duy nhất để mọi agent đọc: luật chung, hợp đồng, và chi tiết backend. Tài liệu này là luật chung cho cả 3 người và 3 agent Claude (A, B, C). Đọc hết trước khi code. Nếu mâu thuẫn với yêu cầu trong chat, hỏi người dùng trước khi làm.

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

## Backend chi tiết (vai B đã làm xong — A và C đọc phần này trước khi dùng API)
Nguồn sự thật của kiểu dữ liệu: `lib/types.ts`.

### Luồng dữ liệu
```
OpenStreetMap ──seed-osm.ts─────┐
Google Form CSV ─import-form──┤→ Supabase (restaurants, reviews, tags)
Người dùng ─POST /api/reviews─┘            │
                                           ▼
                        lib/queries.ts (đọc + gộp reviews/tags)
                                           ▼
                  lib/restaurants.ts (tính điểm, giá TB, khoảng cách, lọc)
                                           ▼
            GET /api/restaurants, /api/restaurants/[id]  → UI, chatbot
```
Mọi phép tính (điểm TB, giá TB, khoảng cách, đang mở, lọc) nằm trong `lib/restaurants.ts`, chạy ở server sau khi đọc DB. UI và chatbot không tự tính lại.

### Schema (`supabase/schema.sql`)
| Bảng | Cột chính | Ghi chú |
|---|---|---|
| `restaurants` | `id` uuid, `google_place_id` unique, `name`, `address`, `lat`, `lng`, `photo_url`, `google_rating` (0–5), `google_ratings_total`, `price_level` (0–4), `opening_hours` jsonb, `data_source` (`google`/`osm`/`manual`) | `photo_url` hiện lưu *photo resource name* của Google (dạng `places/.../photos/...`), chưa phải URL ảnh. Hiển thị ảnh: `<img src={`/api/photo?name=${encodeURIComponent(photo_url)}&w=400`}>` — route redirect tới ảnh, key Places ở lại server. |
| `reviews` | `id`, `restaurant_id` → restaurants, `source` (`google`/`student`), `author_name`, `rating` 1–5, `comment`, `price_paid` (VND, 0–2.000.000, có thể null), `created_at` | Review Google: tối đa 5/quán, được xoá và nạp lại mỗi lần seed. |
| `tags` | `id`, `slug`, `label` | 5 tag có sẵn: `o-cam` Có ổ cắm · `wifi` Có wifi · `ngoi-hoc` Ngồi học được · `an-nhanh` Ăn nhanh <15 phút · `ship-truong` Ship tới trường |
| `restaurant_tags` | `restaurant_id`, `tag_id` | Gắn tag cho quán. Gắn bằng `npm run seed:tags` từ `data/restaurant-tags.json` (tên quán → slug). |

`opening_hours` có dạng `{"periods":[{"open":{"day":1,"hour":8,"minute":0},"close":{"day":1,"hour":21,"minute":0}}]}`. `day`: 0 = Chủ nhật … 6 = Thứ bảy (đúng định dạng Google).

RLS: ai cũng đọc được mọi bảng; chỉ chèn được review có `source = 'student'` bằng anon key. Ghi các bảng khác phải dùng service role (chỉ trong `scripts/`).

### Các phép tính (`lib/restaurants.ts`)
| Hàm | Quy tắc |
|---|---|
| `averageRating(reviews, source="student")` | TB các review cùng `source`, làm tròn 1 chữ số; `null` nếu chưa có. Điểm Google lấy từ `google_rating`, không tính từ bảng reviews. |
| `averagePricePaid(reviews)` | TB các `price_paid` > 0, làm tròn tới 1.000đ; `null` nếu không review nào có giá. |
| `haversineMeters(a, b)` | Khoảng cách đường chim bay, mét. Không phải quãng đường đi bộ. |
| `isOpenNow(hours, now)` | Giờ theo UTC+7. `null` = không có dữ liệu giờ. Hỗ trợ quán qua nửa đêm. Thiếu `close` = mở 24/7. |
| `filterRestaurants(list, filters)` | Xem mục 4. Sắp xếp theo khoảng cách tăng dần. |
| `SCHOOL` | Toạ độ trường (xấp xỉ, cần kiểm tra lại). |

### API
#### `GET /api/restaurants`
| Query | Kiểu | Ý nghĩa |
|---|---|---|
| `maxPrice` | số, VND | Giữ quán có `avg_price_paid <= maxPrice`. **Quán chưa có giá (`avg_price_paid = null`) vẫn được giữ** vì chưa biết. |
| `maxDistance` | số, mét | Khoảng cách từ trường. |
| `q` | chuỗi | Tìm trong tên + `cuisine`, không phân biệt dấu/hoa thường (`com rang` khớp `Cơm rang`). Không tìm trong địa chỉ (tránh `pho` khớp "Phố"). |
| `tags` | `wifi,o-cam` | Quán phải có **đủ mọi** tag. |
| `openNow` | `true` | Chỉ quán chắc chắn đang mở. Quán không rõ giờ bị loại. |

Giá trị sai (chữ, số âm) bị bỏ qua như không truyền, không báo lỗi.

Response 200:
```json
{
  "count": 1,
  "restaurants": [{
    "id": "11111111-1111-4111-8111-111111111111",
    "name": "Cơm rang Cô Lan",
    "address": "Ngõ 52 Phạm Văn Bạch, Cầu Giấy",
    "lat": 21.0341, "lng": 105.7885,
    "google_rating": 4.1, "google_ratings_total": 86, "price_level": 1,
    "student_rating": 4.5, "student_review_count": 2,
    "avg_price_paid": 27000,
    "distance_m": 98, "open_now": true,
    "tags": ["an-nhanh", "ship-truong"]
  }]
}
```
Danh sách **không** kèm `reviews`. Lỗi: `500 { "error": "..." }`.

#### `POST /api/restaurants` — sinh viên thêm quán chưa có trên bản đồ
```json
{ "name": "Bún bò cô Hà", "lat": 21.0345, "lng": 105.788, "address": "Ngõ 20 Duy Tân", "cuisine": "bún", "opening_hours": "06:00-14:00", "added_by": "Lan" }
```
- Bắt buộc: `name` (2–100 ký tự), `lat`, `lng` (số; UI cho chọn điểm trên bản đồ). Quán phải cách trường ≤ 1500m.
- Tuỳ chọn: `address`, `cuisine`, `opening_hours` (cú pháp OSM: `06:00-14:00`, `Mo-Fr 07:00-21:00; Sa,Su 08:00-22:00`), `added_by` (mặc định "Sinh viên Greenwich").
- Quán **hiện ngay** cho mọi người, `data_source = "user"`, kèm `added_by` → UI nên gắn nhãn "Sinh viên thêm".
- `201` + quán mới · `400 { error }` dữ liệu sai · **`409 { error, existing: { id, name } }`** nếu đã có quán cùng tên (bỏ dấu/hoa) cách < 150m → UI mở quán cũ thay vì tạo mới.
- Giá và điểm không gửi ở đây: sau khi tạo, UI gọi `POST /api/reviews` với `id` vừa nhận.
- RLS (`supabase/004_user_restaurants.sql`) chặn cả khi gọi thẳng Supabase bằng anon key: chỉ nguồn `user`, không giả điểm Google/id OSM, trong khung ~1,5km quanh trường.

#### `GET /api/restaurants/[id]`
Cùng shape `RestaurantSummary` như trên nhưng **có** `reviews` (cả Google và sinh viên, phân biệt bằng `source`). `404 { "error": "Không tìm thấy quán" }` nếu không có.

#### `GET /api/photo?name=<photo_url>&w=400`
Redirect 307 tới ảnh Google (`w` 1–1600, mặc định 400, cache 1 giờ). `400` nếu `name` không đúng dạng `places/{id}/photos/{ref}` · `502` nếu Google lỗi. `photo_url = null` → UI hiện ảnh mặc định, không gọi route.

#### `POST /api/reviews`
```json
{ "restaurant_id": "<uuid>", "rating": 4, "comment": "Ngon", "price_paid": 30000, "author_name": "Minh" }
```
- Bắt buộc: `restaurant_id` (uuid), `rating` (số nguyên 1–5).
- Tuỳ chọn: `comment` (tối đa 1000 ký tự), `price_paid` (số nguyên VND 0–2.000.000), `author_name` (tối đa 60 ký tự, mặc định "Sinh viên Greenwich").
- Server luôn ép `source = "student"`, kể cả khi client gửi `google`.
- `201` + review vừa tạo · `400 { "error": "..." }` dữ liệu sai · `500` lỗi DB.
- Chưa có chống spam hay đăng nhập (đồ án demo).

### Dữ liệu giả cho A và C
`lib/mock-data.ts` có 3 quán đúng shape `Restaurant`: một quán rẻ có giá, một quán cafe có tag học tập, một quán mới chưa có review hay giá (để test trạng thái rỗng). Đưa qua `filterRestaurants()` hoặc `summarize()` để có `RestaurantSummary`. Chỉ dùng cho UI và E2E, không dùng cho chatbot thật.

### Dành cho chatbot (C)
- Lấy dữ liệu bằng `fetchRestaurants()` trong `lib/queries.ts` rồi `filterRestaurants()`, không gọi lại Supabase theo kiểu riêng.
- Có thể rút `maxPrice`, số người, tag từ câu hỏi, rồi lọc bằng `filterRestaurants` trước khi đưa cho Claude. Chỉ đưa Claude danh sách đã lọc (kèm `avg_price_paid`, `student_rating`, tag, vài review) để nó không bịa quán.
- `avg_price_paid` có thể `null`: chatbot phải nói "chưa có giá thực tế", không tự đoán.
- `price_level` của Google chỉ là mức 0–4, không phải tiền.

### Dành cho UI (A)
- Hiển thị cạnh nhau `google_rating` và `student_rating`; `student_rating = null` → "Chưa có đánh giá sinh viên".
- `distance_m` là mét: ≥1000 nên hiện dạng "1,2 km".
- `open_now = null` → không hiện nhãn mở/đóng, đừng coi là đóng.
- Giá hiển thị dạng "27k" hoặc "27.000đ"; `avg_price_paid = null` → "Chưa có giá".
- Ghi nguồn "Google Maps" cạnh điểm và review Google.

### Chạy và kiểm tra
```bash
npm test               # unit (tests/unit) + API (tests/api), mock Supabase
npx tsc --noEmit
npm run seed:places    # cần GOOGLE_PLACES_API_KEY + SUPABASE_SERVICE_ROLE_KEY
npm run import:form -- form.csv
```
Seed chạy lại nhiều lần không trùng quán (upsert theo `google_place_id`) và nạp lại review Google. Import Form khớp quán theo **tên chính xác** (không phân biệt hoa thường); dòng không khớp bị bỏ qua và in cảnh báo.

### Giới hạn đã biết
- Toạ độ `SCHOOL` là ước chừng.
- Seed xin `places.reviews` ngay trong Nearby Search; chưa chạy thử với key thật.
- Nearby Search tối đa 20 quán/lần; script gọi 4 nhóm loại rồi gộp, có thể vẫn sót quán.
- Lọc và tính điểm làm trong bộ nhớ sau khi đọc cả bảng: đủ cho vài chục đến vài trăm quán.
- Chưa có phân trang, chưa có test chạy với Supabase thật.

### Nguồn dữ liệu hiện tại: OpenStreetMap (đã chốt, không dùng Google)
- Nhóm **không dùng Google Places** (cần thẻ/billing). Quán lấy từ OpenStreetMap qua Overpass API: miễn phí, không key. Lệnh: `npm run seed:osm` (upsert theo `osm_id`, chạy lại không trùng).
- Supabase project: `findfood` (ref `qrwfcbkfnpjcdjtuanlc`, Singapore). Đã chạy `schema.sql` + `002_osm.sql`, đã seed **105 quán**. Xin URL + anon key từ B qua tin nhắn riêng.
- Đã chạy `004_user_restaurants.sql`: `data_source` thêm giá trị `user`, cột `added_by`, policy cho anon thêm quán.
- Cột thêm (`supabase/002_osm.sql`): `osm_id` ("node/123"), `cuisine` (vd `vietnamese;noodle`, ~50% quán có).
- Với quán OSM: `google_rating`, `google_ratings_total`, `price_level`, `photo_url` đều **null/0**. UI ẩn phần điểm Google và dùng ảnh mặc định; chỉ ~13% quán có giờ mở cửa (`open_now = null` với phần còn lại).
- Điểm và giá **chỉ đến từ review sinh viên** (Google Form + app) → đây là giá trị chính của app.
- **Bắt buộc ghi nguồn** ở footer/trang chi tiết: "Dữ liệu bản đồ © OpenStreetMap contributors" (giấy phép ODbL).
- `scripts/seed-places.ts` và `/api/photo` (Google) giữ lại nhưng **không dùng** khi chưa có key.

## Luật cứng
1. Key và secret chỉ ở `.env.local`, không commit, không in ra log. `SUPABASE_SERVICE_ROLE_KEY` chỉ dùng trong `scripts/` và code server, không bao giờ import vào code chạy ở trình duyệt.
2. UI dùng design tokens từ `tailwind.config` / `DESIGN.md`, không hard-code màu hay cỡ chữ.
3. Chatbot chỉ gợi ý quán có trong DB và luôn kèm giá. Không bịa quán, không bịa giá. Chưa có giá thì nói "chưa có giá thực tế".
4. Dữ liệu OSM ghi nguồn "© OpenStreetMap contributors"; dữ liệu Google (nếu sau này dùng) ghi "Google Maps". Không scrape Foody, ShopeeFood, Google Maps.
5. Test E2E mock AI, không gọi Claude API thật trong CI.
6. Không xoá hay ghi đè dữ liệu trong Supabase của người khác mà chưa hỏi.

## Git flow (bắt buộc — tránh sửa đè nhau)
1. **Mỗi chức năng một nhánh**, tạo từ `main` mới nhất:
   ```bash
   git checkout main && git pull
   git checkout -b feat/<vai>-<tên>      # ví dụ feat/b-filter-api, feat/a-home-page, feat/c-chatbot
   ```
   Sửa lỗi: `fix/<vai>-<tên>`. Chỉ thêm test: `test/<vai>-<tên>`. Cấu hình/tài liệu: `chore/...`, `docs/...`.
2. **Không commit hay push thẳng vào `main`.** Mọi thay đổi vào `main` qua Pull Request.
3. **Chỉ sửa file thuộc vai mình** (bảng sở hữu ở trên). Cần sửa file của vai khác → PR riêng, tag chủ file review.
4. **File dùng chung** (`package.json`, `package-lock.json`, `lib/types.ts`, `tsconfig.json`, `.env.example`, `CLAUDE.md`): báo nhóm trước, sửa ít dòng nhất có thể, không format lại cả file. Thêm thư viện → một PR riêng chỉ đổi `package.json` + lock.
5. Commit dạng `feat: ...`, `fix: ...`, `test: ...`, `docs: ...`, `chore: ...`. Một commit làm một việc.
6. **Trước khi mở PR và trước khi merge:** `git fetch && git rebase origin/main`, rồi `npm test` và `npx tsc --noEmit` phải xanh.
7. **Điều kiện merge:** test + type-check xanh (CI khi đã có), ít nhất 1 người khác review, nhánh đã rebase lên `main` mới nhất. Merge xong xoá nhánh.
8. **Conflict ở file của vai khác:** dừng, hỏi chủ file. Không tự chọn bên, không `--force` lên nhánh người khác.
9. PR nhỏ (dưới ~300 dòng thay đổi). Mô tả PR: làm gì · cách test · có đổi hợp đồng (types/schema/API) không.
10. Đổi hợp đồng (`lib/types.ts`, `supabase/schema.sql`, shape API) → ghi rõ trong PR và cập nhật mục "Backend chi tiết" của file này trong cùng PR.

## TDD
Thêm logic: viết test fail trước, rồi code cho pass, rồi dọn. Logic thuần (điểm TB, giá TB, bộ lọc, validate) phải có unit test ở `tests/unit/`. Luồng người dùng chính có E2E: lọc → xem quán → viết review → chat.

## Lệnh thường dùng
```bash
npm install
npm run dev
npm test               # Vitest
npx tsc --noEmit       # kiểm tra kiểu
npm run seed:osm       # B: nạp quán từ OpenStreetMap (miễn phí)
npm run seed:places    # (không dùng — cần Google key)
npm run import:form -- file.csv   # B: import review từ Google Form
npm run seed:tags      # B: gắn tag từ data/restaurant-tags.json
```

## Skills (`.claude/skills/`)
| Skill | Dùng khi |
|---|---|
| `add-feature` | Bắt đầu bất kỳ chức năng mới nào (nhánh → test → code → PR) |
| `write-test` | Viết unit / API / E2E test |
| `seed-data` | Nạp dữ liệu Places, import Google Form, gắn tag |
| `create-component` | Tạo component UI (A) |
| `chatbot-prompt` | Sửa prompt / logic chatbot (C) |

Dùng skill tương ứng khi làm đúng loại việc đó; quy ước đổi thì cập nhật skill trong cùng PR.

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
