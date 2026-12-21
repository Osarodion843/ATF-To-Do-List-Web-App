import { expect, test } from "@playwright/test";
import { AUTH_TIMEOUT } from "./test-user";

test("the password can be shown to check it, and is hidden again on submit", async ({
  page,
}) => {
  await page.goto("/signup");
  const password = page.getByLabel("Password", { exact: true });
  const show = page.getByRole("button", { name: "Show password" });

  await password.fill("a-long-pass-phrase");
  await expect(password).toHaveAttribute("type", "password");

  // Reveal, then hide again; the button always says what it will do next.
  await show.click();
  await expect(password).toHaveAttribute("type", "text");
  await expect(password).toHaveValue("a-long-pass-phrase");
  await page.getByRole("button", { name: "Hide password" }).click();
  await expect(password).toHaveAttribute("type", "password");

  // Works from the keyboard too.
  await page.getByRole("button", { name: "Show password" }).focus();
  await page.keyboard.press("Enter");
  await expect(password).toHaveAttribute("type", "text");

  // Submitting hides it again, so it is never left on screen.
  await page.getByLabel("Email").fill("not-an-email");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByText("Enter a valid email address")).toBeVisible({
    timeout: AUTH_TIMEOUT,
  });
  await expect(password).toHaveAttribute("type", "password");
});
