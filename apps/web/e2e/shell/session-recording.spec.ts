import { agencyUrl, sessionFile } from "../support/environment";
import { expect, test, type Page } from "../support/fixtures";

/*
 * The dev server has no Clarity project, so the web container's answer and
 * Clarity's script are stood in for here. What's under test is where recording
 * runs: the signed-in app of a site with a project, always masked.
 */
const PROJECT = "abc123test";

/** Counts the times the page asked Clarity for its script. */
async function withClarityProject(page: Page) {
  const loads: string[] = [];
  await page.route("**/clarity-project-id", (route) => route.fulfill({ body: PROJECT }));
  await page.route("https://*.clarity.ms/**", (route) => {
    loads.push(route.request().url());
    return route.fulfill({ contentType: "text/javascript", body: "" });
  });
  return loads;
}

const masked = (page: Page) => page.locator('html[data-clarity-mask="true"]');

for (const subdomain of ["acme", "beta"]) {
  test.describe(`session recording (${subdomain})`, () => {
    test.use({ storageState: sessionFile(subdomain) });

    test("records the signed-in app with the page masked", async ({ page }) => {
      const loads = await withClarityProject(page);
      await page.goto(agencyUrl(subdomain));
      await expect.poll(() => loads).toEqual([`https://www.clarity.ms/tag/${PROJECT}`]);
      await expect(masked(page)).toHaveCount(1);
    });

    test("stays off on a site without a Clarity project", async ({ page }) => {
      const answered = page.waitForResponse("**/clarity-project-id");
      await page.goto(agencyUrl(subdomain));
      await answered;
      await expect(page.getByRole("main")).toBeVisible();
      await expect(masked(page)).toHaveCount(0);
    });
  });
}

test("the sign-in page isn't recorded", async ({ page }) => {
  const loads = await withClarityProject(page);
  await page.goto(agencyUrl("acme", "/sign-in"));
  await expect(page.locator("input[type=password]")).toBeVisible();
  await expect(masked(page)).toHaveCount(0);
  expect(loads).toEqual([]);
});
