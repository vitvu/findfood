---
name: write-test
description: Cách viết test cho findfood bằng Vitest (unit cho lib/, API cho route với Supabase mock) và Playwright (E2E). Dùng khi viết hoặc sửa test.
---

# Viết test

| Loại | Thư mục | Test cái gì |
|---|---|---|
| Unit | `tests/unit/*.test.ts` | Hàm thuần trong `lib/` (tính điểm, giá, lọc, validate) |
| API | `tests/api/*.test.ts` | Route handler trong `app/api/`, **mock Supabase**, không gọi mạng |
| E2E | `tests/e2e/*.spec.ts` | Luồng người dùng bằng Playwright, **mock AI** |

## Quy ước
- `describe` theo tên hàm/route, `it` mô tả hành vi bằng tiếng Việt: `it("giữ quán chưa có giá khi lọc ngân sách")`.
- Dữ liệu mẫu: dùng `lib/mock-data.ts` hoặc factory nhỏ trong file test. Không phụ thuộc giờ hệ thống — truyền `now` vào `isOpenNow`/`filterRestaurants`.
- Mỗi lỗi validate một case (`it.each`). Test cả nhánh lỗi: 400, 404, 500.

## Mock trong API test
```ts
vi.mock("@/lib/queries", () => ({ fetchRestaurants: vi.fn(), fetchRestaurant: vi.fn() }));
// hoặc mock client Supabase:
vi.mock("@/lib/supabase/server", () => ({ supabaseAnon: () => ({ from: () => ({ insert }) }) }));
```
Gọi route trực tiếp: `await GET(new NextRequest("http://x/api/restaurants?maxPrice=30000"))`.
Route động: truyền `{ params: Promise.resolve({ id }) }`.

## Chạy
```bash
npm test                 # unit + API
npx vitest run tests/unit/restaurants.test.ts
npx tsc --noEmit
```
Test phải xanh trước khi mở PR. Test fail thì báo đúng là fail, không xoá hay skip test để qua.
