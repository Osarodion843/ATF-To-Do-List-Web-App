import { randomBytes, randomUUID } from "node:crypto";
import { expect, type Page } from "@playwright/test";

/** Prefix for every account the browser tests create, so teardown can find them. */
export const E2E_EMAIL_PREFIX = "e2e-test-";

/** How long to wait for a sign-up or log-in round trip to Supabase Auth. */
export const AUTH_TIMEOUT = 20_000;

/** A fresh throwaway account. Never a real person's credentials. */
export function newTestUser() {
  return {
    email: `${E2E_EMAIL_PREFIX}${randomUUID()}@example.com`,
    password: randomBytes(18).toString("base64url"),
  };
}

/** Signs up a fresh account and waits for the empty lists page. */
export async function signUp(page: Page) {
  const user = newTestUser();
  await page.goto("/signup");
  await page.getByLabel("Email").fill(user.email);
  await page.getByLabel("Password", { exact: true }).fill(user.password);
  await page.getByRole("button", { name: "Create account" }).click();
  // Supabase Auth hashes the password; parallel sign-ups can take a while.
  await expect(page).toHaveURL(/\/lists$/, { timeout: AUTH_TIMEOUT });
  return user;
}

/** Creates a list from the lists page and opens it. */
export async function createAndOpenList(page: Page, name: string) {
  await page.getByLabel("New list").fill(name);
  await page.getByLabel("New list").press("Enter");
  await page.getByRole("link", { name: new RegExp(name) }).click();
  await expect(page.getByRole("heading", { name })).toBeVisible();
}

/** Adds items one by one with Enter, waiting for each to appear. */
export async function addItems(page: Page, texts: string[]) {
  const input = page.getByLabel("Add an item");
  for (const text of texts) {
    await input.fill(text);
    await input.press("Enter");
    await expect(page.getByRole("checkbox", { name: text })).toBeVisible();
  }
}

/**
 * Runs an action that triggers a Server Action and waits for the server to
 * answer. The UI updates instantly (optimistically), so a test that reloads
 * straight away could otherwise cancel the save in flight.
 */
export async function untilSaved(page: Page, action: () => Promise<void>) {
  const saved = page.waitForResponse(
    (response) =>
      response.request().method() === "POST" &&
      response.request().headers()["next-action"] !== undefined,
  );
  await action();
  await saved;
}
