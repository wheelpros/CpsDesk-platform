import { expectNoViolations } from "../support/accessibility";
import { pickLanguage } from "../support/language-menu";
import { agencyUrl, sessionFile } from "../support/environment";
import { expect, test, type Page } from "../support/fixtures";

/*
 * The seeded agencies aren't demo sites, so the agency reply and the demo
 * endpoints are answered here. What's under test is the bar: shown only on a
 * demo site, listing the other accounts, and switching to the one picked.
 */
const ACCOUNTS = [
  {
    id: "00000000-0000-4000-8000-000000000001",
    name: "Lina Admin",
    email: "admin@demo.test",
    kind: "staff",
    role: "admin",
  },
  {
    id: "00000000-0000-4000-8000-000000000002",
    name: "Northwind Owner",
    email: "client@demo.test",
    kind: "client",
    role: null,
  },
];

async function asDemoSite(page: Page) {
  await page.route("**/api/agency", async (route) => {
    // Playwright fetches from Node, which can't resolve *.localhost: ask localhost with the agency's Host.
    const url = new URL(route.request().url());
    const response = await route.fetch({
      url: url.href.replace(url.hostname, "localhost"),
      headers: { ...route.request().headers(), host: url.host },
    });
    await route.fulfill({ response, json: { ...(await response.json()), demo: true } });
  });
  await page.route("**/api/demo/accounts", (route) => route.fulfill({ json: ACCOUNTS }));
  await page.route("**/api/demo/accounts/switch", (route) =>
    route.fulfill({
      json: { ...ACCOUNTS[1], locale: null, permissions: [], ownsCompany: true },
    }),
  );
}

const copy = {
  en: {
    viewingAs: "Demo · viewing as",
    switchLabel: "Switch demo account",
    switched: /viewing as/,
  },
  ar: {
    viewingAs: "نسخة تجريبية · تتصفح باسم",
    switchLabel: "تبديل الحساب التجريبي",
    switched: /تتصفح باسم/,
  },
};

for (const [subdomain, locale] of [
  ["acme", "en"],
  ["beta", "ar"],
] as const) {
  test.describe(`demo switcher (${locale})`, () => {
    test.use({ storageState: sessionFile(subdomain) });
    const m = copy[locale];

    test("isn't shown on a regular site", async ({ page }) => {
      await page.goto(agencyUrl(subdomain));
      await expect(page.getByRole("main")).toBeVisible();
      await expect(page.getByText(m.viewingAs)).toHaveCount(0);
    });

    test("lists the other accounts and switches to the one picked", async ({ page }) => {
      await asDemoSite(page);
      await page.goto(agencyUrl(subdomain));
      await expect(page.getByText(m.viewingAs)).toBeVisible();
      await expectNoViolations(page);

      await page.getByRole("combobox", { name: m.switchLabel }).click();
      await expect(page.getByRole("option", { name: /Lina Admin/ })).toBeVisible();
      await page.getByRole("option", { name: /Northwind Owner/ }).click();
      await expect(page.getByText(m.switched).first()).toBeVisible();
      await expect(page.getByRole("combobox", { name: m.switchLabel })).toContainText(
        "Northwind Owner",
      );
    });
  });
}

test.describe("demo switcher after a language change", () => {
  test.use({ storageState: sessionFile("beta") });

  test("lists the accounts in the language picked", async ({ page }) => {
    test.skip((page.viewportSize()?.width ?? 0) <= 768, "one run, on desktop, covers the reload");
    await asDemoSite(page);
    // A demo site answers in the language each call asks for.
    await page.route("**/api/demo/accounts", (route) => {
      const english = route.request().headers()["accept-language"]?.startsWith("en");
      return route.fulfill({
        json: [{ ...ACCOUNTS[0], name: english ? "Lina Admin" : "لينا المسؤولة" }],
      });
    });
    await page.goto(agencyUrl("beta"));
    await page.getByRole("combobox", { name: copy.ar.switchLabel }).click();
    await expect(page.getByRole("option", { name: /لينا المسؤولة/ })).toBeVisible();
    await page.keyboard.press("Escape");

    await page.getByRole("button", { name: "مدير بيتا" }).click();
    await pickLanguage(page, /^اللغة/, "English");
    await page.keyboard.press("Escape");

    await page.getByRole("combobox", { name: copy.en.switchLabel }).click();
    await expect(page.getByRole("option", { name: /Lina Admin/ })).toBeVisible();
    await expect(page.getByRole("option", { name: /لينا المسؤولة/ })).toHaveCount(0);
    // The new language reloads the agency too; let that call end with the page.
    await page.unrouteAll({ behavior: "ignoreErrors" });
  });
});
