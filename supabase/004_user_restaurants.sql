-- Cho phép sinh viên tự thêm quán chưa có trên bản đồ (chạy sau 002_osm.sql; độc lập với 003_gmaps.sql).
alter table restaurants drop constraint if exists restaurants_data_source_check;
alter table restaurants add constraint restaurants_data_source_check
  check (data_source in ('google', 'osm', 'manual', 'user'));
alter table restaurants add column if not exists added_by text;  -- tên người thêm (quán data_source = 'user')

-- Anon key là công khai → chặn cả ở DB, không chỉ ở API:
-- chỉ quán nguồn 'user', không giả dữ liệu Google/OSM, tên 2-100 ký tự, trong khung quanh trường.
-- Khung phủ 1,5km quanh cả toạ độ SCHOOL cũ (21.0338,105.7878) và mới (21.024114,105.79026);
-- API kiểm tra chính xác 1500m theo SCHOOL hiện tại.
drop policy if exists "insert user restaurants" on restaurants;
create policy "insert user restaurants" on restaurants for insert with check (
  data_source = 'user'
  and google_place_id is null and osm_id is null and google_rating is null
  and char_length(name) between 2 and 100
  and lat between 21.0106 and 21.0473
  and lng between 105.7733 and 105.8047
);
