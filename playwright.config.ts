import { defineConfig, devices } from "@playwright/test";

const PORT = 3100;
/** Set E2E_BASE_URL to test a deployed site instead of a local build. */
const remoteBaseURL = process.env.E2E_BASE_URL;

/**
 * End-to-end tests. By default they build and start the app locally against
 * the Supabase project in .env.local. Users created by the tests are deleted
 * in the global teardown.
 */
export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: false,
  // Every test does real round trips to Supabase; keep load modest and allow time.
  workers: 2,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  retries: 0,
  reporter: "list",
  globalTeardown: "./tests/e2e/global-teardown.ts",
  use: {
    baseURL: remoteBaseURL ?? `http://localhost:${PORT}`,
    trace: "retain-on-failure",
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "phone", use: { ...devices["Pixel 7"] } },
  ],
  webServer: remoteBaseURL
    ? undefined
    : {
        command: `npm run build && npm run start -- -p ${PORT}`,
        url: `http://localhost:${PORT}/api/health`,
        reuseExistingServer: !process.env.CI,
        timeout: 180_000,
      },
});
