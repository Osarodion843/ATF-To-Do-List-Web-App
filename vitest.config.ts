import { defineConfig } from "vitest/config";

// Unit tests live next to the code; tests/e2e belongs to Playwright.
export default defineConfig({
  test: {
    include: ["src/**/*.test.ts"],
  },
});
