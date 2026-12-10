---
name: add-feature
description: Quy trình làm một chức năng mới trong dự án findfood — tạo nhánh riêng từ main, viết test trước, code, kiểm tra, mở Pull Request. Dùng khi bắt đầu bất kỳ chức năng, API, trang hay script mới nào.
---

# Thêm chức năng mới

1. **Xác định vai và file.** Đọc bảng "Phân vai" trong CLAUDE.md. Chức năng cần sửa file của vai khác → dừng, báo người dùng.
2. **Tạo nhánh từ main mới nhất:**
   ```bash
   git checkout main && git pull
   git checkout -b feat/<vai>-<tên-ngắn>
   ```
3. **Đọc hợp đồng:** `lib/types.ts` và mục "Backend chi tiết" trong CLAUDE.md. Dùng lại kiểu có sẵn, không định nghĩa trùng.
4. **Viết test trước** theo skill `write-test`. Chạy `npm test`, xác nhận test mới FAIL đúng lý do.
5. **Code tối thiểu cho test pass.** Logic tính toán đặt trong `lib/`, route chỉ đọc input → gọi lib → trả JSON.
6. **Kiểm tra:**
   ```bash
   npm test && npx tsc --noEmit
   ```
7. **Commit** (`feat: ...`, một việc một commit), rồi:
   ```bash
   git fetch && git rebase origin/main && npm test
   git push -u origin HEAD
   gh pr create --base main --title "feat: ..." --body "..."
   ```
   Body gồm: Làm gì · Cách test · Có đổi hợp đồng (types/schema/API) không.
8. Đổi hợp đồng → cập nhật CLAUDE.md trong cùng PR. Không tự merge; chờ 1 người review.
