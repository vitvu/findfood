-- Dữ liệu cào từ Google Maps (quyết định của trưởng nhóm, xem CLAUDE.md luật 4).
alter table restaurants add column if not exists photos text[];      -- URL ảnh (googleusercontent), ảnh bìa vẫn ở photo_url
alter table restaurants add column if not exists phone text;
alter table restaurants add column if not exists price_text text;    -- nguyên văn Google, vd "1-100.000 ₫"
