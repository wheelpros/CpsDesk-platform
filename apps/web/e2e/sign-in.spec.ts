import { expect, test } from "./support/fixtures";
import { agencyUrl, DEMO_PASSWORD, directorOf } from "./support/environment";

test("a signed-out visitor is sent to sign in, then back to the page they asked for", async ({
  page,
}) => {
  await page.goto(agencyUrl("acme", "/clients"));
  await expect(page).toHaveURL(/\/sign-in\?redirect=%2Fclients/);
  await page.getByLabel("Email").fill(directorOf("acme"));
  await page.getByLabel("Password", { exact: true }).fill(DEMO_PASSWORD);
  await page.getByRole("button", { name: "Log In" }).click();
  await expect(page.getByRole("heading", { name: "Clients Management" })).toBeVisible();
});

test("the sign-in page is in the agency's language", async ({ page }) => {
  await page.goto(agencyUrl("beta", "/sign-in"));
  await expect(page.getByRole("heading", { name: "تسجيل الدخول" })).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
});

test("submitting an empty form explains each field instead of doing nothing", async ({ page }) => {
  await page.goto(agencyUrl("acme", "/sign-in"));
  const submit = page.getByRole("button", { name: "Log In" });
  await expect(submit).toBeEnabled();
  await submit.click();
  await expect(page.getByText("Enter your email address.")).toBeVisible();
  await expect(page.getByText("Enter your password.")).toBeVisible();
});

test("a field's error waits for the field to be left, and clears on the next keystroke", async ({
  page,
}) => {
  await page.goto(agencyUrl("acme", "/sign-in"));
  await page.getByLabel("Email").fill("not-an-email");
  await expect(page.getByText("Enter an email like name@company.com.")).toHaveCount(0);
  await page.getByLabel("Password", { exact: true }).focus();
  await expect(page.getByText("Enter an email like name@company.com.")).toBeVisible();
  await page.getByLabel("Email").press("End");
  await page.getByLabel("Email").pressSequentially("@acme.test");
  await expect(page.getByText("Enter an email like name@company.com.")).toHaveCount(0);
});

test("a wrong password says what to check, without revealing whether the email exists", async ({
  page,
}) => {
  await page.goto(agencyUrl("acme", "/sign-in"));
  await page.getByLabel("Email").fill(directorOf("acme"));
  await page.getByLabel("Password", { exact: true }).fill("not-the-password");
  await page.getByRole("button", { name: "Log In" }).click();
  await expect(page.getByRole("alert")).toContainText("don’t match an account here");
});

test("signing out ends the session and protects the app again", async ({ page }) => {
  await page.goto(agencyUrl("beta", "/sign-in"));
  await page.getByLabel("البريد الإلكتروني").fill(directorOf("beta"));
  await page.getByLabel("كلمة المرور", { exact: true }).fill(DEMO_PASSWORD);
  await page.getByRole("button", { name: "تسجيل الدخول" }).click();
  await expect(page.getByRole("heading", { name: "لوحة التحكم" })).toBeVisible();

  await signOut(page, "مدير بيتا");
  await expect(page).toHaveURL(/\/sign-in/);
  await page.goto(agencyUrl("beta", "/clients"));
  await expect(page).toHaveURL(/\/sign-in/);
});

/** Sign out from the account card, opening the phone drawer first where there is one. */
async function signOut(page: import("@playwright/test").Page, name: string) {
  const menu = page.getByRole("button", { name: "فتح القائمة" });
  if (await menu.isVisible()) await menu.click();
  await page.getByRole("button", { name }).click();
  await page.getByRole("menuitem", { name: "تسجيل الخروج" }).click();
}

async function signInAs(page: import("@playwright/test").Page, email: string) {
  await page.goto(agencyUrl("acme", "/sign-in"));
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(DEMO_PASSWORD);
  await page.getByRole("button", { name: "Log In" }).click();
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
}

test("an Admin doesn't see Clients Management and is sent to a page they can open", async ({
  page,
}) => {
  await signInAs(page, "admin@acme.test");
  await expect(page.getByRole("link", { name: "Clients Management" })).toHaveCount(0);
  await page.goto(agencyUrl("acme", "/clients"));
  await expect(page).toHaveURL(agencyUrl("acme", "/"));
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
});

test("a Super Admin sees clients but can't add one", async ({ page }) => {
  await signInAs(page, "super-admin@acme.test");
  await page.goto(agencyUrl("acme", "/clients"));
  await expect(page.getByText("Northwind Trading")).toBeVisible();
  await expect(page.getByRole("button", { name: "Add client" })).toHaveCount(0);
});

test("a failed Google round trip explains what to try instead", async ({ page }) => {
  await page.goto(agencyUrl("acme", "/sign-in?error=google"));
  await expect(page.getByRole("alert")).toContainText("Google sign-in didn’t work");
});

test("the password can be shown to check it, and hidden again", async ({ page }) => {
  await page.goto(agencyUrl("acme", "/sign-in"));
  const password = page.getByLabel("Password", { exact: true });
  await password.fill("typed-secret");
  await expect(password).toHaveAttribute("type", "password");
  await page.getByRole("button", { name: "Show password" }).click();
  await expect(password).toHaveAttribute("type", "text");
  await page.getByRole("button", { name: "Hide password" }).click();
  await expect(password).toHaveAttribute("type", "password");
});

test("buttons, tabs and the password toggle show the pointing hand", async ({ page }) => {
  await page.goto(agencyUrl("acme", "/sign-in"));
  const cursorOf = (locator: import("@playwright/test").Locator) =>
    locator.evaluate((element) => getComputedStyle(element).cursor);
  expect(await cursorOf(page.getByRole("button", { name: "Log In" }))).toBe("pointer");
  expect(await cursorOf(page.getByRole("button", { name: "Show password" }))).toBe("pointer");
  expect(await cursorOf(page.getByRole("button", { name: "عربي" }))).toBe("pointer");
  expect(await cursorOf(page.getByRole("link", { name: "Register" }))).toBe("pointer");
});
