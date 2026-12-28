import type { DemoAccount } from "@cpsdesk/contracts";
import ar from "../../src/locales/ar/settings-demo-links.json" with { type: "json" };
import arHub from "../../src/locales/ar/settings.json" with { type: "json" };
import arShared from "../../src/locales/ar/common.json" with { type: "json" };
import en from "../../src/locales/en/settings-demo-links.json" with { type: "json" };
import enHub from "../../src/locales/en/settings.json" with { type: "json" };
import enShared from "../../src/locales/en/common.json" with { type: "json" };
import { api } from "../settings/settings-pages";
import { agencyUrl, DEMO_PASSWORD, sessionFile } from "../support/environment";
import { expect, test, type Page } from "../support/fixtures";
import { expectFits, fill, isPhone, unique } from "../support/portal";
import { demoUrl, LANGUAGES, MAIN_DEMO } from "./demo-site";

const COPY_READY_MS = 90_000;

const copy = {
  en: {
    ...en.settings.demoLinks,
    tile: enHub.settings.sections.demoLinks.title,
    shared: enShared.shared,
  },
  ar: {
    ...ar.settings.demoLinks,
    tile: arHub.settings.sections.demoLinks.title,
    shared: arShared.shared,
  },
};

const dialog = (page: Page) => page.getByRole("dialog");
const row = (page: Page, company: string) =>
  page.getByRole("row").or(page.getByRole("listitem")).filter({ hasText: company });

for (const { language, locale } of LANGUAGES) {
  const m = copy[language];

  test.describe(`the Demo links page in ${language}`, () => {
    test.use({ locale, storageState: sessionFile(MAIN_DEMO) });

    test("makes a link, gives it more time, stops it and deletes it", async ({
      page,
      context,
    }, info) => {
      test.setTimeout(COPY_READY_MS * 2);
      await context.grantPermissions(["clipboard-read", "clipboard-write"]);
      const company = unique("Haddad");
      const choose = async (action: string) => {
        await row(page, company).getByRole("button").click();
        const role = isPhone(info) ? "button" : "menuitem";
        await page.getByRole(role, { name: action, exact: true }).click();
      };

      await page.goto(demoUrl("/settings"));
      await page.getByRole("link", { name: new RegExp(`^${m.tile}`) }).click();
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(m.tile);
      await expectFits(page);

      await page.getByRole("button", { name: m.new }).click();
      await page.getByRole("button", { name: m.form.submit }).click();
      await expect(page.getByText(m.errors.visitorName)).toBeVisible();
      await expectFits(page);
      await page.getByLabel(m.form.visitorName).fill("Lina Haddad");
      await page.getByLabel(m.form.company, { exact: true }).fill(company);
      await page.getByLabel(m.form.email).fill("lina@haddad.example");
      await page.getByLabel(m.form.type).click();
      await page.getByRole("option", { name: m.types.marketing_agency }).click();
      await page.getByRole("button", { name: m.form.submit }).click();

      const link = page.getByLabel(m.made.label);
      await expect(link).toHaveValue(/\/try\/.+/);
      await expectFits(page);
      await page.getByRole("button", { name: m.made.copy }).click();
      await expect(page.getByText(m.made.copied)).toBeVisible();
      expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
        await link.inputValue(),
      );
      await page.getByRole("button", { name: m.shared.close }).first().click();
      await expect(dialog(page)).toHaveCount(0);

      const demo = row(page, company);
      await expect(demo).toContainText(m.states.not_opened, { timeout: COPY_READY_MS });
      await expectFits(page);

      await choose(m.extend.action);
      await page.getByLabel(m.extend.days).fill("3");
      await page.getByRole("button", { name: m.extend.action }).click();
      await expect(page.getByText(m.extend.done)).toBeVisible();

      await choose(m.stop.action);
      await page.getByRole("button", { name: m.stop.action, exact: true }).click();
      await expect(page.getByText(m.stop.done)).toBeVisible();
      await expect(demo).toContainText(m.states.stopped);

      await choose(m.remove.action);
      await page.getByLabel(fill(m.shared.typeToConfirm, { word: "DELETE" })).fill("DELETE");
      await expectFits(page);
      await page.getByRole("button", { name: m.remove.action, exact: true }).click();
      await expect(page.getByText(m.remove.done)).toBeVisible();
      await expect(demo).toHaveCount(0);
    });
  });
}

test.describe("who sees Demo links", () => {
  const settings = (page: Page) => page.locator('a[href="/settings/demo-links"]');

  test("nobody but the main demo's Director", async ({ browser, contextOptions }) => {
    const context = await browser.newContext({
      ...contextOptions,
      storageState: sessionFile(MAIN_DEMO),
    });
    const page = await context.newPage();
    // The same Director on a site that gives no demos.
    await page.goto(agencyUrl(MAIN_DEMO, "/settings"));
    await expect(page.locator('a[href="/settings/staff"]')).toBeVisible();
    await expect(settings(page)).toHaveCount(0);

    await page.goto(demoUrl("/settings"));
    await expect(settings(page)).toBeVisible();
    const accounts = await api<DemoAccount[]>(page, "GET", "/demo/accounts");
    const admin = accounts.find((account) => account.role === "admin")!;
    await context.clearCookies();
    await page.goto(demoUrl("/sign-in"));
    await api(page, "POST", "/auth/sign-in", { email: admin.email, password: DEMO_PASSWORD });
    await page.goto(demoUrl("/settings/demo-links"));
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByRole("table")).toHaveCount(0);
    const refused = await page.evaluate(() => fetch("/api/demo/links").then((res) => res.status));
    expect(refused).toBe(403);
    await context.close();
  });
});
