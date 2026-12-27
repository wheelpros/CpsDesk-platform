import { expectNoViolations } from "../support/accessibility";
import { agencyUrl, sessionFile } from "../support/environment";
import { expect, test, type Page } from "../support/fixtures";

/*
 * The dev server has no Clarity project, so the web container's answer and
 * Clarity's script are stood in for here. What's under test is where recording
 * runs, the signed-in app of a site with a project, and the notice that says so.
 */
const PROJECT = "abc123test";

/** Counts the times the page asked Clarity for its script. */
async function withClarityProject(page: Page, answer = PROJECT) {
  const loads: string[] = [];
  await page.route("**/clarity-project", (route) => route.fulfill({ body: answer }));
  await page.route("https://*.clarity.ms/**", (route) => {
    loads.push(route.request().url());
    return route.fulfill({ contentType: "text/javascript", body: "" });
  });
  return loads;
}

const NOTICES = [
  {
    subdomain: "acme",
    title: "We record how the portal is used",
    privacy: "Privacy policy",
    close: "Got it",
  },
  {
    subdomain: "beta",
    title: "نسجّل طريقة استخدام البوابة",
    privacy: "سياسة الخصوصية",
    close: "حسنًا",
  },
];

const masked = (page: Page) => page.locator('html[data-clarity-mask="true"]');

for (const { subdomain, title, privacy, close } of NOTICES) {
  test.describe(`session recording (${subdomain})`, () => {
    test.use({ storageState: sessionFile(subdomain) });

    test("records the signed-in app with the page masked", async ({ page }) => {
      const loads = await withClarityProject(page);
      await page.goto(agencyUrl(subdomain));
      await expect.poll(() => loads).toEqual([`https://www.clarity.ms/tag/${PROJECT}`]);
      await expect(masked(page)).toHaveCount(1);
    });

    test("shows the text on a site with sample data", async ({ page }) => {
      await withClarityProject(page, `${PROJECT} show-text`);
      await page.goto(agencyUrl(subdomain));
      await expect(page.locator('html[data-clarity-unmask="true"]')).toHaveCount(1);
      await expect(masked(page)).toHaveCount(0);
    });

    test("says so in the corner where lines end, until it is closed", async ({ page }) => {
      await withClarityProject(page);
      await page.goto(agencyUrl(subdomain));
      const notice = page.getByRole("region", { name: title });
      await expect(notice).toBeVisible();
      const box = (await notice.boundingBox())!;
      const { width, height } = page.viewportSize()!;
      const endGap = subdomain === "beta" ? box.x : width - box.x - box.width;
      expect(endGap).toBeGreaterThan(0);
      expect(endGap).toBeLessThan(40);
      expect(box.y).toBeGreaterThan(height / 3);
      expect(box.y + box.height).toBeLessThanOrEqual(height);
      await expect(notice.getByRole("link", { name: privacy })).toHaveAttribute(
        "href",
        "https://cpsdesk.com/privacy/#portal-recordings",
      );
      await expectNoViolations(page);

      await notice.getByRole("button", { name: close }).click();
      await expect(notice).toHaveCount(0);
      await page.reload();
      await expect(masked(page)).toHaveCount(1);
      await expect(notice).toHaveCount(0);
    });

    test("stays off on a site without a Clarity project", async ({ page }) => {
      const answered = page.waitForResponse("**/clarity-project");
      await page.goto(agencyUrl(subdomain));
      await answered;
      await expect(page.getByRole("main")).toBeVisible();
      await expect(masked(page)).toHaveCount(0);
      await expect(page.getByRole("region", { name: title })).toHaveCount(0);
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
