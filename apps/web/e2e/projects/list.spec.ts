import ar from "../../src/locales/ar/index";
import en from "../../src/locales/en/index";
import { expectNoViolations } from "../support/accessibility";
import { agencyUrl, DEMO_PASSWORD, sessionFile } from "../support/environment";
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

for (const { agency, copy } of [
  { agency: "acme", copy: en },
  { agency: "beta", copy: ar },
]) {
  test.describe(`${agency} project list errors`, () => {
    test.use({ storageState: sessionFile(agency) });

    test("explains denied access instead of asking for a reload", async ({ page }) => {
      await page.route(
        (url) => url.pathname === "/api/projects",
        (route) =>
          route.fulfill({
            status: 403,
            json: { error: { code: "forbidden", message: "Denied" } },
          }),
      );
      await page.goto(agencyUrl(agency, "/projects"));
      await expect(page.getByRole("alert").filter({ hasText: copy.errors.noAccess })).toBeVisible();
      await expect(page.getByText(copy.errors.loadFailed, { exact: true })).toHaveCount(0);
    });
  });
}
