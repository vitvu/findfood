import { defineConfig } from "@playwright/test";

const PORT = 3100;
const baseURL = `http://127.0.0.1:${PORT}`;

// E2E luôn chạy với AI_MOCK=1: không gọi Claude thật (luật cứng 5).
export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: { baseURL },
  webServer: {
    command: `npm run build && npx next start -p ${PORT}`,
    url: `${baseURL}/api/chat`,
    timeout: 240_000,
    reuseExistingServer: !process.env.CI,
    // NEXT_PUBLIC_USE_MOCK=1: UI dùng lib/mock-data.ts, không cần Supabase trong CI.
    env: { AI_MOCK: "1", ANTHROPIC_API_KEY: "", NEXT_PUBLIC_USE_MOCK: "1" },
  },
});
