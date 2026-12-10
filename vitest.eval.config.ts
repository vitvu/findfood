import { defineConfig } from "vitest/config";
import { loadEnv } from "vite";
import path from "node:path";

// Riêng cho eval gọi Claude thật: đọc .env.local, chạy tuần tự, timeout dài.
export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "."),
      "server-only": path.resolve(__dirname, "tests/server-only-stub.ts"),
    },
  },
  test: {
    include: ["lib/ai/evals/**/*.eval.ts"],
    env: loadEnv("", process.cwd(), ""),
    testTimeout: 60_000,
    fileParallelism: false,
  },
});
