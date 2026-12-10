---
name: seed-data
description: Nạp và kiểm tra dữ liệu Supabase cho findfood — seed quán từ Google Places, import review sinh viên từ CSV Google Form, gắn tag. Dùng khi cần đưa dữ liệu thật vào DB hoặc kiểm tra dữ liệu.
---

# Nạp dữ liệu

## Điều kiện
- Đã chạy `supabase/schema.sql` rồi `supabase/002_osm.sql` trên project Supabase của nhóm.
- `.env.local` có `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` (Google key không cần). Không in key ra log hay chat.

## 1. Quán từ OpenStreetMap (nguồn chính)
```bash
npm run seed:osm
```
- Overpass API, miễn phí, không key. Upsert theo `osm_id`. Cần `supabase/002_osm.sql` đã chạy.
- `overpass-api.de` chặn mạng nhóm → script thử các mirror trong `ENDPOINTS`.
- Ghi nguồn "© OpenStreetMap contributors".

### (Không dùng) Google Places
```bash
npm run seed:places
```
- Gọi Nearby Search bán kính 1km quanh `SCHOOL`, upsert theo `google_place_id` → chạy lại không trùng.
- Review Google của mỗi quán bị xoá rồi nạp lại (tối đa 5).
- Nguồn hiển thị: "Google Maps".

## 2. Review sinh viên từ Google Form
**Tạo Form** (làm lại mỗi khi danh sách quán đổi):
```bash
npm run form:make     # sinh google-form/create-form.gs + google-form/form-choices.json
```
script.google.com → Dự án mới → dán `create-form.gs` → chọn hàm `createForm` → Chạy → cấp quyền → lấy link trong Execution log. Commit `form-choices.json` (nhãn dropdown → restaurant_id).

**Import**: Sheet câu trả lời → Tệp → Tải xuống → CSV, rồi:
```bash
npm run import:form -- path/to/form.csv
```
- Đọc cột theo **tiêu đề câu hỏi** (`Q` trong `lib/form.ts`), không theo thứ tự cột. Đổi tiêu đề trong `Q` → phải tạo lại Form.
- Giá chấp nhận `30000`, `30k`, `30.000đ`, `30` (hiểu là 30.000đ).
- Câu "Quán có gì?" → tự gắn tag cho quán.
- **Chạy lại cùng file sẽ nhân đôi review** → chỉ import các dòng mới (xoá dòng đã import khỏi CSV).

## 3. Gắn tag sinh viên
Sửa `data/restaurant-tags.json`: `"Tên quán đúng như DB": ["wifi", "o-cam"]`. Slug hợp lệ: `o-cam`, `wifi`, `ngoi-hoc`, `an-nhanh`, `ship-truong`. Khoá bắt đầu bằng `_` bị bỏ qua.
```bash
npm run seed:tags
```
Chạy lại không trùng (upsert). Tên quán hoặc slug sai được in cảnh báo.

## 4. Kiểm tra sau khi nạp
Trong Supabase SQL editor:
```sql
select count(*) from restaurants;
select source, count(*) from reviews group by source;
select t.slug, count(*) from restaurant_tags rt join tags t on t.id = rt.tag_id group by t.slug;
```
Rồi gọi `GET /api/restaurants` khi chạy `npm run dev`.

## Không được
- Không scrape Foody/ShopeeFood/Google Maps.
- Không xoá dữ liệu người khác đã nạp khi chưa hỏi.
- Không commit file CSV có tên thật của sinh viên.
