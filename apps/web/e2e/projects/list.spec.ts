import ar from "../../src/locales/ar.json" with { type: "json" };
import en from "../../src/locales/en.json" with { type: "json" };
import { expectNoViolations } from "../support/accessibility";
import { agencyUrl, DEMO_PASSWORD } from "../support/environment";
import { expect, test } from "../support/fixtures";

type Copy = typeof en.projects;

const LANGUAGES = [
  { name: "English", subdomain: "acme", m: en.projects },
  { name: "Arabic", subdomain: "beta", m: ar.projects as unknown as Copy },
] as const;

for (const { name, subdomain, m } of LANGUAGES) {
  test(`the projects list filters by status in ${name}`, async ({ page }) => {
    await page.goto(agencyUrl(subdomain, "/sign-in"));
    await page.locator("input[type=email]").fill(`director@${subdomain}.test`);
    await page.locator("input[type=password]").fill(DEMO_PASSWORD);
    await page.locator("button[type=submit]").click();
    await expect(page).not.toHaveURL(/sign-in/);
    await page.goto(agencyUrl(subdomain, "/projects"));

    await page.getByRole("combobox", { name: m.filterStatus }).click();
    await page.getByRole("option", { name: m.bucket.completed }).click();
    await expect(page.getByRole("combobox", { name: m.filterStatus })).toHaveText(
      m.bucket.completed,
    );

    // Only completed rows stay; the tiles above still count everything.
    const rows = page.locator("[aria-busy=false][aria-live=polite]");
    await expect(rows.getByText(m.bucket.active, { exact: true })).toHaveCount(0);
    await expect(rows.getByText(m.bucket.upcoming, { exact: true })).toHaveCount(0);
    await expectNoViolations(page);
  });
}
