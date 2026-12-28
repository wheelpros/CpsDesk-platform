import type { Browser } from "@playwright/test";
import { expect, test, type Page } from "../support/fixtures";
import { expectFits, fill } from "../support/portal";
import { deleteLink, demoUrl, LANGUAGES, makeLink, stopLink } from "./demo-site";

/** A copy is filled through the real API, which takes a slow machine a while. */
const COPY_READY_MS = 90_000;

const heading = (page: Page) => page.getByRole("heading", { level: 1 });
const at = (page: Page, path: string) => new URL(path, page.url()).href;

/** A browser that has never been here. */
const anotherDevice = async (browser: Browser, use: object): Promise<Page> =>
  (await browser.newContext(use)).newPage();

for (const { language, locale, text } of LANGUAGES) {
  test.describe(`a private demo in ${language}`, () => {
    test.use({ locale });

    /*
     * No tab here loads more than four pages: the dev server sends each one as
     * some 1500 files, and Chromium stalls a tab that has asked for too many.
     */
    test("opens from its link on any device, says what is left of it, and ends when it is stopped", async ({
      page,
      browser,
      contextOptions,
      request,
    }) => {
      test.setTimeout(COPY_READY_MS * 2);
      const { link, url } = await makeLink(request);

      await page.goto(url);
      await expect(heading(page)).toHaveText(text.welcome.title);
      await expect(page.getByText(link.company)).toBeVisible();
      await expectFits(page);
      const open = page.getByRole("button", { name: text.welcome.open });
      await expect(open).toBeEnabled({ timeout: COPY_READY_MS });
      await open.click();

      await expect(page).toHaveURL(/\/\/demo-[a-z0-9]{8}\.[^/]+\/$/);
      await expect(page).toHaveTitle(new RegExp(link.company));
      await expect(page.getByText(fill(text.sevenDaysLeft, { count: 7 }))).toBeVisible();
      await expect(page.getByRole("link", { name: text.talkToUs })).toBeVisible();
      await expect(page.getByRole("combobox", { name: text.switchLabel })).toContainText(
        "Lina Haddad",
      );
      await expect(page.getByRole("button", { name: "Lina Haddad" })).toBeVisible();
      await expectFits(page);

      await page.goto(at(page, "/projects"));
      await expect(
        page.getByText(fill(text.allowance, { additions: 5, deletions: 2 })),
      ).toBeVisible();
      await page.goto(at(page, "/settings/departments"));
      await expect(page.getByText(text.lookOnly)).toBeVisible();

      const colleague = await anotherDevice(browser, contextOptions);
      await colleague.goto(at(page, "/"));
      await expect(heading(colleague)).toHaveText(text.door.title);
      await expectFits(colleague);
      await colleague.goto(url);
      await colleague.getByRole("button", { name: text.welcome.open }).click();
      await expect(colleague.getByRole("link", { name: text.talkToUs })).toBeVisible();

      await stopLink(request, link);
      await colleague.reload();
      await expect(heading(colleague)).toHaveText(text.ended.title);

      const later = await anotherDevice(browser, contextOptions);
      await later.goto(url);
      await expect(heading(later)).toHaveText(text.ended.title);
      await expect(later.getByRole("link", { name: text.ended.ask })).toBeVisible();
      await expectFits(later);

      await deleteLink(request, link);
      await later.reload();
      await expect(heading(later)).toHaveText(text.welcome.notFound);
      await expectFits(later);
    });

    test("is the demo site's only way in: nobody can ask for an account", async ({ page }) => {
      await page.goto(demoUrl("/sign-up"));
      await expect(page).toHaveURL(/\/sign-in$/);
      await expect(page.locator("input[type=password]")).toBeVisible();
      await expect(page.locator('a[href="/sign-up"]')).toHaveCount(0);
    });
  });
}
