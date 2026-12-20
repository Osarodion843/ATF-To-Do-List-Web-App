import { expect, test, type Page } from "@playwright/test";

const htmlTheme = (page: Page) =>
  page.evaluate(() => document.documentElement.getAttribute("data-theme"));
const pageBackground = (page: Page) =>
  page.evaluate(() => getComputedStyle(document.body).backgroundColor);

test.describe("theme", () => {
  test("follows the system setting when nothing is saved", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    await page.goto("/login");
    expect(await htmlTheme(page)).toBe("dark");
    expect(await pageBackground(page)).toBe("rgb(17, 17, 20)");

    // A live change of the system setting is followed too.
    await page.emulateMedia({ colorScheme: "light" });
    await expect.poll(() => htmlTheme(page)).toBe("light");
    expect(await pageBackground(page)).toBe("rgb(247, 247, 248)");
  });

  test("the toggle switches theme and the choice survives a reload", async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: "light" });
    await page.goto("/login");

    await page.getByRole("button", { name: "Switch to dark theme" }).click();
    expect(await htmlTheme(page)).toBe("dark");
    await expect(
      page.getByRole("button", { name: "Switch to light theme" }),
    ).toBeVisible();

    // Saved choice beats the system setting, and is applied before React runs.
    await page.reload({ waitUntil: "domcontentloaded" });
    expect(await htmlTheme(page)).toBe("dark");
    await page.emulateMedia({ colorScheme: "light" });
    expect(await htmlTheme(page)).toBe("dark");
  });
});
