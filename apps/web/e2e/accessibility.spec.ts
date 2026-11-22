import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "./fixtures";
import { agencyUrl, sessionFile } from "./support";

const SIGNED_IN = [
  { subdomain: "beta", path: "/", heading: "لوحة التحكم" },
  { subdomain: "beta", path: "/clients", heading: "إدارة العملاء" },
  { subdomain: "acme", path: "/", heading: "Dashboard" },
  { subdomain: "acme", path: "/clients", heading: "Clients Management" },
];

const SIGNED_OUT = [
  { subdomain: "acme", path: "/forgot-password", heading: "Forgot password" },
  { subdomain: "beta", path: "/forgot-password", heading: "نسيت كلمة المرور" },
  { subdomain: "acme", path: `/reset-password#token=${"A".repeat(43)}`, heading: "Reset password" },
  { subdomain: "beta", path: "/reset-password", heading: "إعادة تعيين كلمة المرور" },
  { subdomain: "acme", path: "/accept-invitation", heading: "Join Acme Agency" },
  { subdomain: "acme", path: "/sign-up", heading: "Request an account" },
  { subdomain: "beta", path: "/sign-up", heading: "طلب حساب" },
  { subdomain: "beta", path: "/accept-invitation", heading: "انضم إلى استوديو بيتا" },
];

for (const { subdomain, path, heading } of SIGNED_OUT) {
  test(`${subdomain}${path.split("#")[0]} meets WCAG 2.1 AA`, async ({ page }) => {
    await page.goto(agencyUrl(subdomain, path));
    await expect(page.getByRole("heading", { name: heading })).toBeVisible();
    await expectNoViolations(page);
  });
}

const SIGN_IN = [
  { subdomain: "beta", heading: "تسجيل الدخول" },
  { subdomain: "acme", heading: "Log In" },
];

async function expectNoViolations(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(results.violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
}

for (const { subdomain, path, heading } of SIGNED_IN) {
  test.describe(() => {
    test.use({ storageState: sessionFile(subdomain) });
    test(`${subdomain}${path} meets WCAG 2.1 AA`, async ({ page }) => {
      await page.goto(agencyUrl(subdomain, path));
      await expect(page.getByRole("heading", { name: heading })).toBeVisible();
      await expectNoViolations(page);
    });
  });
}

// Forgot password keeps the dark theme that Log In and Register leave out.
for (const { subdomain, heading } of [
  { subdomain: "acme", heading: "Forgot password" },
  { subdomain: "beta", heading: "نسيت كلمة المرور" },
]) {
  test.describe(() => {
    test.use({ colorScheme: "dark" });
    test(`${subdomain}/forgot-password meets WCAG 2.1 AA in dark mode`, async ({ page }) => {
      await page.goto(agencyUrl(subdomain, "/forgot-password"));
      await expect(page.getByRole("heading", { name: heading })).toBeVisible();
      await expectNoViolations(page);
    });
  });
}

for (const { subdomain, heading } of SIGN_IN) {
  test.describe(() => {
    test.use({ colorScheme: "dark" });
    test(`${subdomain} sign-in page meets WCAG 2.1 AA in dark mode, where it stays light`, async ({
      page,
    }) => {
      await page.goto(agencyUrl(subdomain, "/sign-in"));
      await expect(page.getByRole("heading", { name: heading })).toBeVisible();
      await expectNoViolations(page);
    });
  });

  test(`${subdomain} sign-in page meets WCAG 2.1 AA, including its errors`, async ({ page }) => {
    await page.goto(agencyUrl(subdomain, "/sign-in"));
    await expect(page.getByRole("heading", { name: heading })).toBeVisible();
    await expectNoViolations(page);
    await page.getByRole("button", { name: heading }).click();
    await expectNoViolations(page);
  });
}
