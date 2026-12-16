import ar from "../../src/locales/ar";
import en from "../../src/locales/en";
import { expectNoViolations } from "../support/accessibility";
import { agencyUrl, sessionFile } from "../support/environment";
import { expect, test } from "../support/fixtures";

for (const { agency, copy } of [
  { agency: "acme", copy: en },
  { agency: "beta", copy: ar },
]) {
  test.describe(agency, () => {
    test.use({ storageState: sessionFile(agency), reducedMotion: "reduce" });

    test("the first Tab skips repeated navigation without changing the route", async ({ page }) => {
      await page.goto(agencyUrl(agency, "/clients"));
      const main = page.getByRole("main");
      await expect(main.getByRole("heading", { level: 1 })).toBeVisible();
      await expect(page).toHaveTitle(new RegExp(copy.nav.clientsManagement));
      const url = page.url();
      await page.keyboard.press("Tab");
      const skip = page.getByRole("link", { name: copy.shell.skipToContent });
      await expect(skip).toBeFocused();
      await expect(skip).toBeInViewport({ ratio: 1 });
      await page.keyboard.press("Enter");
      await expect(main).toBeFocused();
      await expect(page).toHaveURL(url);
      await page.keyboard.press("Tab");
      await expect(main.locator(":focus")).toHaveCount(1);
      await expectNoViolations(page);
    });
  });
}
