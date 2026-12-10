# DESIGN.md — findfood Web (Liquid Glass)

Nguồn: Stitch project "findfood Web — Hôm nay ăn gì?", design system "findfood Web Liquid Glass".
Tokens nằm trong `app/globals.css` (`@theme`, Tailwind v4 — không còn `tailwind.config`). Component chỉ dùng class token, không hard-code màu.

## Màu
| Token | Giá trị | Dùng cho |
|---|---|---|
| `primary` | #FF6B1A | Nút chính, giá, chip đang chọn, pin bản đồ |
| `primary-strong` | #E85A0C | Hover nút chính |
| `primary-soft` | #FFF1E8 | Nền ô giá, tab nav đang chọn |
| `success` / `success-soft` | #34C759 / #E8F8EC | "Đang mở", điểm SV Greenwich |
| `danger` | #FF3B30 | Lỗi, "Đã đóng" |
| `label` / `secondary` / `tertiary` | #1C1C1E / #6E6E73 / #AEAEB2 | Chữ chính / phụ / mờ |
| `canvas` | #F2F2F7 | Nền trang |
| `line` | đen 8% | Viền, đường kẻ |

## Kính (Liquid Glass)
- `glass`: trắng 68%, blur 28px + saturate 180%, viền trắng 60%, `shadow-glass`. Dùng cho nav, panel, card trên bản đồ.
- `glass-strong`: trắng 86%, cho card cần đọc rõ (thống kê, card quán đang chọn).

## Chữ (Inter, có tiếng Việt)
`text-title` 32px · `text-section` 20px · `text-body` 15px · `text-caption` 13px.

## Bo góc
`rounded-panel` 24px (panel) · `rounded-card` 16px (card) · `rounded-full` (nút, chip, nav).

## Bố cục (desktop-first)
- Nav kính nổi trên cùng: Khám phá / Chatbot / Random.
- Khám phá `/`: bản đồ phủ nền, panel trái 420px (tìm kiếm, lọc, danh sách), card quán đang chọn nổi trên bản đồ.
- Chi tiết `/restaurants/[id]`: cột nội dung + cột phải dính (nút "Viết review", mini map, chỉ đường).
- Viết review `/restaurants/[id]/review`, Chatbot `/chat`, Random `/random`.

## Bản đồ
MapLibre GL + OpenFreeMap (`positron`): miễn phí, không key, ghi nguồn © OpenStreetMap. Pin cam ghi giá ("27k"), pin trắng "?" khi chưa có giá, pin đen "🎓 Greenwich", vòng nét đứt 1 km.

## Quy ước hiển thị
Theo CLAUDE.md mục "Dành cho UI": điểm Google (ghi "Google Maps") cạnh điểm SV; `null` → "Chưa có đánh giá sinh viên" / "Chưa có giá"; `open_now = null` → không hiện nhãn; khoảng cách "98 m" / "1,2 km".

## Dữ liệu
`components/data.ts` gọi API thật. Đặt `NEXT_PUBLIC_USE_MOCK=1` trong `.env.local` để chạy bằng `lib/mock-data.ts` khi chưa có Supabase.
