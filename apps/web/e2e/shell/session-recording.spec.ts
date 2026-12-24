import { expectNoViolations } from "../support/accessibility";
import { agencyUrl, sessionFile } from "../support/environment";
import { expect, test, type Page } from "../support/fixtures";

/*
 * The dev server has no Clarity project, so the web container's answer and
 * Clarity's script are stood in for here. What's under test is the promise:
 * nothing loads before a yes, everything on the page is masked after it, and
 * the answer can be changed.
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

const copy = {
  en: {
    question: "Can we record how you use the portal?",
    allow: "Allow recording",
    decline: "No thanks",
    menu: "Session recording",
    director: "Acme Director",
  },
  ar: {
    question: "هل تسمح لنا بتسجيل طريقة استخدامك للبوابة؟",
    allow: "السماح بالتسجيل",
    decline: "لا، شكرًا",
    menu: "تسجيل الجلسات",
    director: "مدير بيتا",
  },
};

for (const [subdomain, locale] of [
  ["acme", "en"],
  ["beta", "ar"],
] as const) {
  test.describe(`session recording (${locale})`, () => {
    test.use({ storageState: sessionFile(subdomain) });
    const m = copy[locale];

    test("isn't offered on a site without a Clarity project", async ({ page }) => {
      const answered = page.waitForResponse("**/clarity-project-id");
      await page.goto(agencyUrl(subdomain));
      await answered;
      await expect(page.getByRole("main")).toBeVisible();
      await expect(page.getByRole("region", { name: m.question })).toHaveCount(0);
    });

    test("loads nothing before a yes or after a no", async ({ page }) => {
      const loads = await withClarityProject(page);
      await page.goto(agencyUrl(subdomain));
      const question = page.getByRole("region", { name: m.question });
      await expect(question).toBeVisible();
      await expectNoViolations(page);

      await question.getByRole("button", { name: m.decline }).click();
      await expect(question).toHaveCount(0);
      await page.reload();
      await expect(page.getByRole("main")).toBeVisible();
      await expect(question).toHaveCount(0);
      expect(loads).toEqual([]);
    });

    test("records the masked page after a yes, until it is turned off", async ({ page }) => {
      const loads = await withClarityProject(page);
      await page.goto(agencyUrl(subdomain));
      await page.getByRole("button", { name: m.allow }).click();
      await expect.poll(() => loads).toEqual([`https://www.clarity.ms/tag/${PROJECT}`]);
      await expect(page.locator("html")).toHaveAttribute("data-clarity-mask", "true");

      await page.getByRole("button", { name: m.director }).click();
      const row = page.getByRole("menuitemcheckbox", { name: m.menu });
      await expect(row).toBeChecked();
      await expectNoViolations(page);
      const reloaded = page.waitForEvent("load");
      await row.click();
      await reloaded;

      await expect(page.getByRole("main")).toBeVisible();
      await expect(page.locator("html")).not.toHaveAttribute("data-clarity-mask", "true");
      expect(loads).toHaveLength(1);
    });
  });
}
