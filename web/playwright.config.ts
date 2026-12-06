import { defineConfig, devices } from "@playwright/test";
import { TEST_DATABASE_URL, TEST_HEALTH_ENV, TEST_PAYMENT_ENV, TEST_SESSION_SECRET } from "./test/support/test-db";

const PORT = 3102;

export default defineConfig({
  testDir: "test/e2e",
  globalSetup: "./test/e2e/global-setup.ts",
  fullyParallel: false,
  workers: 1,                       // chung một DB test
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    locale: "vi-VN",
    timezoneId: "Asia/Ho_Chi_Minh",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    { name: "desktop-chromium", use: { ...devices["Desktop Chrome"], viewport: { width: 1366, height: 900 } } },
    { name: "mobile-chromium", use: { ...devices["Pixel 7"] }, grep: /@dat-mon/ },
  ],
  webServer: {
    // Cần `npm run build` trước. Server dùng DB test, không dùng .env.local.
    command: `node node_modules/next/dist/bin/next start -p ${PORT}`,
    url: `http://127.0.0.1:${PORT}/api/health`,
    reuseExistingServer: false,
    timeout: 120_000,
    env: { ...TEST_PAYMENT_ENV, ...TEST_HEALTH_ENV, DATABASE_URL: TEST_DATABASE_URL, SESSION_SECRET: TEST_SESSION_SECRET, NODE_ENV: "production" },
  },
});
