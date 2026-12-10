import { expect, test } from "@playwright/test";

// Luồng chính trên giao diện: lọc → xem quán → viết review → chat.
// Server E2E build với NEXT_PUBLIC_USE_MOCK=1 (lib/mock-data.ts) và AI_MOCK=1, không gọi Supabase/Claude.
test("lọc → xem quán → viết review → hỏi chatbot", async ({ page }) => {
  await page.goto("/");
  const rows = page.getByTestId("restaurant-row");
  await expect(rows.first()).toBeVisible();
  const total = await rows.count();
  expect(total).toBeGreaterThan(0);

  // Lọc theo tag Wifi → chỉ còn quán có wifi
  await page.getByRole("button", { name: /Wifi/ }).click();
  await expect(page.getByTestId("result-count")).toHaveText(/^1 quán/);
  await expect(rows).toHaveCount(1);
  await expect(rows.first()).toContainText("Cafe Góc Học");

  // Bấm quán → panel chi tiết kiểu Google Maps ngay trên bản đồ
  await rows.first().click();
  await expect(page.getByTestId("sheet-name")).toHaveText("Cafe Góc Học");
  // Mở trang quán đầy đủ
  await page.getByRole("link", { name: "Trang quán" }).click();
  await expect(page.getByTestId("restaurant-name")).toHaveText("Cafe Góc Học");
  await expect(page.getByTestId("avg-price")).toContainText("45.000");

  // Viết review: chưa chọn sao → báo lỗi
  await page.getByTestId("write-review").click();
  await page.getByTestId("submit-review").click();
  await expect(page.getByText("Vui lòng chọn số sao")).toBeVisible();

  await page.getByTestId("star-5").click();
  await page.getByTestId("price-input").fill("40000");
  await page.getByTestId("comment-input").fill("Ngồi học cả chiều, wifi khoẻ");
  await page.getByTestId("submit-review").click();
  await expect(page.getByText("Đã gửi review")).toBeVisible();
  await expect(page).toHaveURL(/\/restaurants\/22222222-/);

  // Hỏi chatbot → 2–3 gợi ý, mỗi gợi ý đều có giá hoặc "chưa có giá thực tế"
  await page.getByTestId("nav-chat").click();
  await page.getByTestId("chat-input").fill("Còn 50k, cần chỗ ngồi học");
  await page.getByTestId("chat-input").press("Enter");
  const cards = page.getByTestId("chat-suggestion");
  await expect(cards.first()).toBeVisible();
  for (const text of await cards.allTextContents()) expect(text).toMatch(/~\d+k|Chưa có giá/i);
});

test("vòng quay chọn ra một quán", async ({ page }) => {
  await page.goto("/random");
  await page.getByRole("button", { name: "Đang mở" }).click(); // tắt lọc đang mở
  await page.getByTestId("spin").click();
  await expect(page.getByTestId("random-result").getByRole("link", { name: /Xem quán/ })).toBeVisible({ timeout: 5000 });
});
