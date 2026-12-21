import { expect, test, type Page } from "@playwright/test";
import { signUp } from "./test-user";

const card = (page: Page) =>
  page.getByRole("region", { name: "Notifications on this device" });

test.describe("when the browser has not been asked yet", () => {
  // Headless Chromium reports "denied" even when Playwright grants the
  // permission, so simulate a browser that has not been asked yet.
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(Notification, "permission", {
        get: () => "default",
      });
    });
  });

  test("the lists page offers to turn them on", async ({ page }) => {
    await signUp(page);
    await expect(card(page)).toBeVisible();
    await expect(
      card(page).getByRole("button", { name: "Turn on notifications" }),
    ).toBeVisible();
  });
});

test("when notifications are blocked, it explains how to allow them", async ({
  page,
}) => {
  // Playwright's browser blocks notifications unless a test grants them.
  await signUp(page);
  await expect(card(page)).toContainText("Notifications are blocked");
  await expect(card(page).getByRole("button")).toHaveCount(0);
});

test("the app can be installed and its service worker is served fresh", async ({
  request,
}) => {
  const manifest = await request.get("/manifest.webmanifest");
  expect(manifest.ok()).toBe(true);
  expect(await manifest.json()).toMatchObject({
    name: "To-Do",
    display: "standalone",
    start_url: "/lists",
  });

  const worker = await request.get("/sw.js");
  expect(worker.ok()).toBe(true);
  expect(worker.headers()["cache-control"]).toContain("no-store");
  expect(await worker.text()).toContain('addEventListener("push"');

  const icon = await request.get("/icon-192.png");
  expect(icon.headers()["content-type"]).toBe("image/png");
});
