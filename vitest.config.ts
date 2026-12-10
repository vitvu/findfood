import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  resolve: { alias: {
      "@": path.resolve(__dirname, "."),
      // "server-only" chỉ chặn import ở client bundle; trong test thay bằng module rỗng.
      "server-only": path.resolve(__dirname, "tests/server-only-stub.ts"),
    } },
  // Test không gọi Supabase/Claude thật: chatbot dùng dữ liệu + model giả.
  test: { include: ["tests/unit/**/*.test.ts", "tests/api/**/*.test.ts"], env: { AI_MOCK: "1" } },
});
