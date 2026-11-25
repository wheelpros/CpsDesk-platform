import { expect, test as setup } from "@playwright/test";
import { agencyUrl, DEMO_PASSWORD, directorOf, sessionFile } from "./support/environment";

// Through the browser: it resolves *.localhost itself, which Node's DNS doesn't everywhere.
for (const subdomain of ["acme", "beta"]) {
  setup(`sign in to ${subdomain}`, async ({ page }) => {
    await page.goto(agencyUrl(subdomain, "/sign-in"));
    await page.locator("input[type=email]").fill(directorOf(subdomain));
    await page.locator("input[type=password]").fill(DEMO_PASSWORD);
    await page.locator("button[type=submit]").click();
    await expect(page).not.toHaveURL(/sign-in/);
    await page.context().storageState({ path: sessionFile(subdomain) });
  });
}
