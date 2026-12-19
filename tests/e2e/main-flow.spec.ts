import { expect, test } from "@playwright/test";
import { newTestUser } from "./test-user";

test("a signed-out visitor is sent to the login page", async ({ page }) => {
  await page.goto("/lists");
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole("heading", { name: "Log in" })).toBeVisible();
});

test("sign up, make a list, tick an item, log out and back in", async ({
  page,
}) => {
  const user = newTestUser();

  // Sign up and land on the empty lists page.
  await page.goto("/signup");
  await page.getByLabel("Email").fill(user.email);
  await page.getByLabel("Password").fill(user.password);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/lists$/);
  await expect(page.getByText("Create your first list")).toBeVisible();

  // Create a list (Enter submits) and open it.
  await page.getByLabel("New list").fill("Groceries");
  await page.getByLabel("New list").press("Enter");
  await page.getByRole("link", { name: /Groceries/ }).click();
  await expect(page.getByRole("heading", { name: "Groceries" })).toBeVisible();

  // Add two items.
  const addItem = page.getByLabel("Add an item");
  await addItem.fill("Milk");
  await addItem.press("Enter");
  await expect(page.getByText("Milk")).toBeVisible();
  await addItem.fill("Bread");
  await addItem.press("Enter");
  await expect(page.getByText("2 open")).toBeVisible();

  // Tick one: it moves to "Done" and the count drops.
  await page.getByRole("checkbox", { name: "Milk" }).check();
  const done = page.getByRole("region", { name: /Done/ });
  await expect(done.getByRole("checkbox", { name: "Milk" })).toBeChecked();
  await expect(page.getByText("1 open")).toBeVisible();

  // The change is saved on the server.
  await page.reload();
  await expect(done.getByRole("checkbox", { name: "Milk" })).toBeChecked();
  await expect(page.getByText("1 open")).toBeVisible();

  // The lists page shows the same count.
  await page.getByRole("link", { name: "← All lists" }).click();
  await expect(
    page.getByRole("link", { name: /Groceries\s*1 open/ }),
  ).toBeVisible();

  // Log out: protected pages now redirect to login.
  await page.getByRole("button", { name: "Log out" }).click();
  await expect(page).toHaveURL(/\/login$/);
  await page.goBack();
  await expect(page.getByRole("link", { name: /Groceries/ })).toHaveCount(0);
  await page.goto("/lists");
  await expect(page).toHaveURL(/\/login$/);

  // Log back in: the data is still there.
  await page.getByLabel("Email").fill(user.email);
  await page.getByLabel("Password").fill(user.password);
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page).toHaveURL(/\/lists$/);
  await expect(
    page.getByRole("link", { name: /Groceries\s*1 open/ }),
  ).toBeVisible();
});

test("wrong password shows a message that does not reveal which field was wrong", async ({
  page,
}) => {
  await page.goto("/login");
  await page.getByLabel("Email").fill(newTestUser().email);
  await page.getByLabel("Password").fill("definitely-not-right");
  await page.getByRole("button", { name: "Log in" }).click();
  // Scoped to the form: Next.js adds its own role="alert" route announcer.
  await expect(page.locator("form").getByRole("alert")).toHaveText(
    "Incorrect email or password",
  );
});
