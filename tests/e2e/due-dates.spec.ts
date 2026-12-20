import { expect, test, type Page } from "@playwright/test";
import { createAndOpenList, signUp } from "./test-user";

// A time zone unlike both the dev machine's and the server's (UTC), so the
// test proves due dates are shown in the user's own local time.
test.use({ timezoneId: "Asia/Tokyo", locale: "en-GB" });

/** A datetime-local value for `hoursFromNow`, in the browser's time zone. */
function localInputValue(page: Page, hoursFromNow: number) {
  return page.evaluate((hours) => {
    const d = new Date(Date.now() + hours * 3_600_000);
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }, hoursFromNow);
}

async function addItemDue(page: Page, text: string, due: string) {
  await page.getByLabel("Add an item").fill(text);
  await page
    .getByLabel(/Due .*date and time/)
    .first()
    .fill(due);
  await page.getByLabel("Add an item").press("Enter");
  await expect(page.getByRole("checkbox", { name: text })).toBeVisible();
}

const row = (page: Page, text: string) =>
  page
    .getByRole("listitem")
    .filter({ has: page.getByRole("checkbox", { name: text }) });

test("due dates show in local time, flag overdue items and feed Due soon", async ({
  page,
}) => {
  await signUp(page);
  await createAndOpenList(page, "Deadlines");

  await addItemDue(page, "Pay rent", "2026-01-01T09:00");
  await addItemDue(page, "Call landlord", await localInputValue(page, 2));
  await page.getByLabel("Add an item").fill("No date");
  await page.getByLabel("Add an item").press("Enter");
  await expect(page.getByRole("checkbox", { name: "No date" })).toBeVisible();

  // Overdue is marked in words, not only colour; a future date is not.
  await expect(row(page, "Pay rent")).toContainText("Overdue");
  await expect(row(page, "Call landlord")).toContainText("Due");
  await expect(row(page, "Call landlord")).not.toContainText("Overdue");

  // Shown in Tokyo time (9:00, where UTC would read 0:00), also after a full page load, where the
  // server renders UTC and the inline script corrects it before paint.
  await expect(row(page, "Pay rent")).toContainText("Thu 1 Jan, 9:00");
  await page.reload();
  await expect(row(page, "Pay rent")).toContainText("Thu 1 Jan, 9:00");

  // The Due soon panel lists both dated items, but not the undated one.
  await page.getByRole("link", { name: "← All lists" }).click();
  const panel = page.getByRole("region", { name: /Due soon/ });
  await expect(panel).toContainText("Pay rent");
  await expect(panel).toContainText("Overdue");
  await expect(panel).toContainText("Call landlord");
  await expect(panel).toContainText("Deadlines");
  await expect(panel).not.toContainText("No date");

  // Ticking an overdue item removes its warning and takes it out of the panel.
  await panel.getByRole("link", { name: /Pay rent/ }).click();
  await page.getByRole("checkbox", { name: "Pay rent" }).check();
  await expect(row(page, "Pay rent")).not.toContainText("Overdue");

  // Clearing a due date while editing removes it.
  await page.getByRole("button", { name: 'Edit "Call landlord"' }).click();
  await page
    .getByLabel(/Due .*date and time/)
    .last()
    .fill("");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(row(page, "Call landlord")).not.toContainText("Due");

  await page.getByRole("link", { name: "← All lists" }).click();
  await expect(page.getByRole("region", { name: /Due soon/ })).toHaveCount(0);
});
