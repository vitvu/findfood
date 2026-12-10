---
name: seed-data
description: Nạp và kiểm tra dữ liệu Supabase cho findfood — seed quán từ Google Places, import review sinh viên từ CSV Google Form, gắn tag. Dùng khi cần đưa dữ liệu thật vào DB hoặc kiểm tra dữ liệu.
---

# Nạp dữ liệu

## Điều kiện
- Đã chạy `supabase/schema.sql` trên project Supabase của nhóm.
- `.env.local` có `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `GOOGLE_PLACES_API_KEY`. Không in key ra log hay chat.

## 1. Quán từ Google Places
```bash
npm run seed:places
```
- Gọi Nearby Search bán kính 1km quanh `SCHOOL`, upsert theo `google_place_id` → chạy lại không trùng.
- Review Google của mỗi quán bị xoá rồi nạp lại (tối đa 5).
- Nguồn hiển thị: "Google Maps".

## 2. Review sinh viên từ Google Form
Xuất CSV từ Google Sheets của Form. Cột theo thứ tự: Tên quán, Số sao (1-5), Nhận xét, Giá đã trả (VND), Tên.
```bash
npm run import:form -- path/to/form.csv
```
Khớp quán theo tên chính xác (không phân biệt hoa thường). Dòng không khớp/không hợp lệ bị bỏ qua và in cảnh báo → sửa tên trong CSV rồi chạy lại các dòng đó.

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
