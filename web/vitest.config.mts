import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["test/api/**/*.test.ts"],
    globalSetup: ["test/support/global-setup.ts"],
    fileParallelism: false,   // chung một DB test
    testTimeout: 20_000,
    hookTimeout: 120_000,
  },
});
