import ar from "../src/locales/ar/index";
import en from "../src/locales/en/index";
import { expectNoViolations } from "./support/accessibility";
import { signInAsClient } from "./support/client-pages";
import { agencyUrl } from "./support/environment";
import { expect, test } from "./support/fixtures";
import { expectNoSideScroll } from "./support/portal";

const EMAIL = 'a[href="mailto:support@acme.test"]';
const WHATSAPP = 'a[href="https://wa.me/447700900100"]';

test.describe("the support contact set in Settings", () => {
  for (const [lang, m] of [
    ["en", en],
    ["ar", ar],
  ] as const) {
    test.describe(lang, () => {
      test.use({ locale: lang });

      test("is on the pages before signing in", async ({ page }) => {
        for (const path of ["/sign-in", "/sign-up", "/forgot-password"]) {
          await page.goto(agencyUrl("acme", path));
          await expect(page.getByText(m.auth.needHelp)).toBeVisible();
          await expect(page.locator(EMAIL)).toHaveText("support@acme.test");
          await expect(page.locator(WHATSAPP)).toHaveText(m.helpCenter.contact.whatsapp);
          await expectNoViolations(page);
          await expectNoSideScroll(page);
        }
      });

      test("is in the client's Help Center, beside Messages", async ({ page }) => {
        await signInAsClient(page, "acme", "client@acme.test", m.nav.dashboard);
        await page.goto(agencyUrl("acme", "/help"));
        const contact = page.getByRole("region", { name: m.helpCenter.contact.title });
        await expect(contact.getByRole("link")).toHaveCount(3);
        await expect(contact.locator(EMAIL)).toBeVisible();
        await expect(contact.locator(WHATSAPP)).toContainText("+44 7700 900100");
        await expectNoViolations(page);
        await expectNoSideScroll(page);
        await contact.getByRole("link", { name: m.nav.messages }).click();
        await expect(page).toHaveURL(agencyUrl("acme", "/messages"));
      });
    });
  }

  test("is left out where the agency gave none", async ({ page }) => {
    await page.goto(agencyUrl("beta", "/sign-in"));
    await expect(page.locator("button[type=submit]")).toBeVisible();
    await expect(page.getByText(ar.auth.needHelp)).toHaveCount(0);

    await signInAsClient(page, "beta", "client@beta.test", ar.nav.dashboard);
    await page.goto(agencyUrl("beta", "/help"));
    const contact = page.getByRole("region", { name: ar.helpCenter.contact.title });
    await expect(contact.getByRole("link")).toHaveCount(1);
    await expect(contact.getByRole("link", { name: ar.nav.messages })).toBeVisible();
  });
});
