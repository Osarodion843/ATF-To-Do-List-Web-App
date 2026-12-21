import { expect, test } from "@playwright/test";
import { addItems, createAndOpenList, signUp, untilSaved } from "./test-user";

test("filter by All / Open / Done and clear completed items", async ({
  page,
}) => {
  await signUp(page);
  await createAndOpenList(page, "Chores");
  await addItems(page, ["Laundry", "Dishes", "Vacuum"]);

  // Nothing is done yet, so "Clear completed" is disabled.
  const clear = page.getByRole("button", { name: /Clear completed/ });
  await expect(clear).toBeDisabled();

  // Wait for each save, since the page is reloaded further down.
  await untilSaved(page, () =>
    page.getByRole("checkbox", { name: "Laundry" }).check(),
  );
  await untilSaved(page, () =>
    page.getByRole("checkbox", { name: "Dishes" }).check(),
  );
  await expect(page.getByText("1 open")).toBeVisible();

  const tabs = page.getByRole("navigation", { name: "Show items" });

  // Open: only the unfinished item, and the choice is in the URL.
  await tabs.getByRole("link", { name: /Open/ }).click();
  await expect(page).toHaveURL(/\?filter=open$/);
  await expect(page.getByRole("checkbox", { name: "Vacuum" })).toBeVisible();
  await expect(page.getByRole("checkbox", { name: "Laundry" })).toHaveCount(0);

  // Done: only the finished items. The filter survives a refresh.
  await tabs.getByRole("link", { name: /Done/ }).click();
  await expect(page).toHaveURL(/\?filter=done$/);
  await page.reload();
  await expect(page.getByRole("checkbox", { name: "Laundry" })).toBeChecked();
  await expect(page.getByRole("checkbox", { name: "Vacuum" })).toHaveCount(0);
  await expect(tabs.getByRole("link", { name: /Done/ })).toHaveAttribute(
    "aria-current",
    "page",
  );

  // Cancel leaves everything; confirming deletes only the done items.
  await clear.click();
  const dialog = page.getByRole("dialog", { name: "Clear completed items?" });
  await expect(dialog).toContainText("The 2 done items in Chores");
  await dialog.getByRole("button", { name: "Cancel" }).click();
  await expect(page.getByRole("checkbox", { name: "Laundry" })).toBeVisible();

  await clear.click();
  await dialog.getByRole("button", { name: "Clear completed" }).click();
  await expect(page.getByText("No completed items yet.")).toBeVisible();
  await expect(clear).toBeDisabled();

  // All: the open item is untouched and the count is unchanged.
  await tabs.getByRole("link", { name: /All/ }).click();
  await expect(page).toHaveURL(/\/lists\/[^?]+$/);
  await expect(page.getByRole("checkbox", { name: "Vacuum" })).toBeVisible();
  await expect(page.getByText("1 open")).toBeVisible();
});
