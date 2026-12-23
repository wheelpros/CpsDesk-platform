import { agencyUrl, sessionFile } from "../support/environment";
import { expect, test, type Page } from "../support/fixtures";

const SESSION = "/api/auth/me";
const signedOut = { status: 401, json: { error: { code: "unauthorized", message: "Signed out" } } };

/** Every call finds the session over, and the page's own data hears of it before the session check. */
async function endSession(page: Page) {
  await page.route("**/api/**", async (route) => {
    const isSession = new URL(route.request().url()).pathname === SESSION;
    if (isSession) await new Promise((resolve) => setTimeout(resolve, 500));
    await route.fulfill(signedOut);
  });
}

const AGENCIES = [
  { agency: "acme", signIn: "Log In", tryAgain: "Try again", dashboard: "Dashboard" },
  { agency: "beta", signIn: "تسجيل الدخول", tryAgain: "حاول مرة أخرى", dashboard: "لوحة التحكم" },
];

for (const { agency, signIn, tryAgain, dashboard } of AGENCIES) {
  test.describe(agency, () => {
    test.use({ storageState: sessionFile(agency) });

    test("coming back after the session ended leads to sign-in", async ({ page }) => {
      await page.goto(agencyUrl(agency, "/projects"));
      await expect(page.getByRole("main").getByRole("heading").first()).toBeVisible();
      await endSession(page);
      await page.evaluate(() => window.dispatchEvent(new Event("visibilitychange")));
      await expect(page).toHaveURL(/\/sign-in\?redirect=%2Fprojects/);
      await expect(page.getByRole("heading", { name: signIn })).toBeVisible();
    });

    test("a server that doesn't answer at first can be tried again", async ({ page }) => {
      await page.route(`**${SESSION}`, (route) => route.fulfill({ status: 502, body: "" }));
      await page.goto(agencyUrl(agency));
      await expect(page.getByRole("alert")).toBeVisible();
      await page.unroute(`**${SESSION}`);
      await page.getByRole("button", { name: tryAgain }).click();
      await expect(page.getByRole("heading", { name: dashboard })).toBeVisible();
    });
  });
}
