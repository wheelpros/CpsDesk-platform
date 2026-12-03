import { expect, test } from "../support/fixtures";
import { agencyUrl } from "../support/environment";

test("a client asks for an account from the Register tab and is told what happens next", async ({
  page,
}) => {
  await page.goto(agencyUrl("acme", "/sign-in"));
  await page.getByRole("link", { name: "Register" }).click();
  await expect(page.getByRole("link", { name: "Register" })).toHaveAttribute(
    "aria-current",
    "page",
  );
  await page.getByLabel("Full name").fill("Huda Ali");
  // A fresh address each run: a second request for the same one is quietly ignored.
  await page.getByLabel("Work email").fill(`huda+${Date.now()}@desert-rose.test`);
  await page.getByLabel("Company name").fill("Desert Rose");
  await page.getByLabel("Password", { exact: true }).fill("a-long-enough-passphrase");
  await page.getByRole("button", { name: "Register" }).click();
  await expect(page.getByRole("heading", { name: "Request sent" })).toBeVisible();
  await expect(page.getByText("Acme Agency will review your request")).toBeVisible();
});

test("each missing field is named, in Arabic too", async ({ page }) => {
  await page.goto(agencyUrl("beta", "/sign-up"));
  await page.getByRole("button", { name: "إنشاء حساب" }).click();
  await expect(page.getByText("أدخل اسمك.")).toBeVisible();
  await expect(page.getByText("أدخل اسم شركتك، فبه سيعرفك الفريق.")).toBeVisible();
  await expect(page.getByText("أدخل كلمة مرور جديدة.")).toBeVisible();
});
