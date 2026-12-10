---
name: create-component
description: Tạo component UI cho findfood theo design tokens (Stitch / DESIGN.md / tailwind.config). Dùng khi tạo hoặc sửa component trong components/. (Khung — vai A hoàn thiện.)
---

# Tạo component (vai A hoàn thiện)

- Đặt trong `components/`, một component một file, tên PascalCase.
- Chỉ dùng design tokens từ `tailwind.config` / `DESIGN.md`. Không hard-code màu, cỡ chữ.
- Nhận dữ liệu theo kiểu trong `lib/types.ts` (`RestaurantSummary`, `Review`). Không tự tính điểm/giá — đã có sẵn trong dữ liệu API.
- Quy tắc hiển thị xem CLAUDE.md, mục "Dành cho UI (A)": giá `null` → "Chưa có giá", `open_now = null` → không hiện nhãn, ghi nguồn "Google Maps".
- Dữ liệu thử: `lib/mock-data.ts`.

TODO (A): thêm token cụ thể, cấu trúc props, ví dụ component mẫu.
