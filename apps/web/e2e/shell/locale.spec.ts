import { expect, test } from "@playwright/test";
import { agencyUrl } from "../support/environment";

test.describe("an Arabic browser on an English agency", () => {
  test.use({ locale: "ar-EG" });

  test("opens in Arabic, right to left", async ({ page }) => {
    await page.goto(agencyUrl("acme", "/sign-in"));
    await expect(page.locator("html")).toHaveAttribute("lang", "ar");
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  });

  test("keeps English once the visitor picks it", async ({ page }) => {
    await page.goto(agencyUrl("acme", "/sign-in"));
    await page.evaluate(() => localStorage.setItem("cpsdesk.locale", "en"));
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
  });
});

test.describe("a browser in a language the portal doesn't offer", () => {
  test.use({ locale: "fr-FR" });

  test("falls back to the agency's default", async ({ page }) => {
    await page.goto(agencyUrl("beta", "/sign-in"));
    await expect(page.locator("html")).toHaveAttribute("lang", "ar");
    await page.goto(agencyUrl("acme", "/sign-in"));
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
  });
});
