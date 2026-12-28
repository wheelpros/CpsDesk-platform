import ar from "../../src/locales/ar/demo.json" with { type: "json" };
import en from "../../src/locales/en/demo.json" with { type: "json" };
import { expectNoViolations } from "../support/accessibility";
import { pickLanguage } from "../support/language-menu";
import { agencyUrl, sessionFile } from "../support/environment";
import { expect, test, type Page } from "../support/fixtures";
import { fill } from "../support/portal";

/*
 * The seeded agencies aren't demo sites, so the agency reply and the demo
 * endpoints are answered here. What's under test is the bar: shown only on a
 * demo site, listing the roles by name alone, and switching to the one picked.
 * The account menu and the profile page name nobody either.
 */
const ACCOUNTS = [
  {
    id: "00000000-0000-4000-8000-000000000001",
    kind: "staff",
    role: "director",
    name: null,
  },
  {
    id: "00000000-0000-4000-8000-000000000003",
    kind: "staff",
    role: "admin",
    name: null,
  },
  {
    id: "00000000-0000-4000-8000-000000000002",
    kind: "client",
    role: null,
    name: null,
  },
];
const CLIENT = {
  ...ACCOUNTS[2],
  name: "Northwind Owner",
  email: "client@demo.test",
  locale: null,
  permissions: [],
  ownsCompany: true,
};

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
  await page.route("**/api/demo/accounts/switch", (route) => route.fulfill({ json: CLIENT }));
}

const LANGUAGES = {
  en: { text: en.demo, roles: ["Director", "Admin", "Client"] },
  ar: { text: ar.demo, roles: ["المدير", "مسؤول", "عميل"] },
};
const switchIn = (page: Page, { text }: (typeof LANGUAGES)["en" | "ar"]) =>
  page.getByRole("combobox", { name: text.switchLabel });

for (const [subdomain, locale] of [
  ["acme", "en"],
  ["beta", "ar"],
] as const) {
  test.describe(`demo switcher (${locale})`, () => {
    test.use({ storageState: sessionFile(subdomain) });
    const { text, roles } = LANGUAGES[locale];
    const [director, , client] = roles;

    test("isn't shown on a regular site", async ({ page }) => {
      await page.goto(agencyUrl(subdomain));
      await expect(page.getByRole("main")).toBeVisible();
      await expect(page.getByText(text.viewingAs)).toHaveCount(0);
    });

    test("lists the roles without anyone's name and switches to the one picked", async ({
      page,
    }) => {
      await asDemoSite(page);
      await page.goto(agencyUrl(subdomain));
      await expect(page.getByText(text.viewingAs)).toBeVisible();
      const roleSwitch = switchIn(page, LANGUAGES[locale]);
      await expect(roleSwitch).toHaveText(director!);
      await expectNoViolations(page);

      await roleSwitch.click();
      await expect(page.getByRole("option")).toHaveText(roles);
      await page.getByRole("option", { name: client }).click();
      await expect(page.getByText(fill(text.switched, { role: client! }))).toBeVisible();
      await expect(roleSwitch).toHaveText(client!);
      await expectNoViolations(page);
    });

    test("calls the signed-in person by their role in the account menu and on their profile", async ({
      page,
    }) => {
      await asDemoSite(page);
      const profile = page.waitForResponse("**/api/me/profile");
      await page.goto(agencyUrl(subdomain, "/profile"));
      const { name } = await (await profile).json();
      await expect(
        page.getByRole("heading", { level: 2, name: director, exact: true }),
      ).toBeVisible();
      await expect(page.getByRole("button", { name: director, exact: true })).toBeVisible();
      await expect(page.getByText(name)).toHaveCount(0);
      await expect(page.locator("input[autocomplete=name]")).toHaveCount(0);
      await expectNoViolations(page);
    });
  });
}

test.describe("demo switcher after a language change", () => {
  test.use({ storageState: sessionFile("beta") });

  test("lists the roles in the language picked, and loads the page again in it", async ({
    page,
  }) => {
    test.skip((page.viewportSize()?.width ?? 0) <= 768, "one run, on desktop, covers the reload");
    await asDemoSite(page);
    await page.goto(agencyUrl("beta"));
    await switchIn(page, LANGUAGES.ar).click();
    await expect(page.getByRole("option")).toHaveText(LANGUAGES.ar.roles);
    await page.keyboard.press("Escape");

    // A demo site answers in the language each call asks for.
    const askedAgain = page.waitForRequest(
      (request) =>
        request.url().endsWith("/api/demo/accounts") &&
        request.headers()["accept-language"]?.startsWith("en") === true,
    );
    await page.getByRole("button", { name: LANGUAGES.ar.roles[0], exact: true }).click();
    await pickLanguage(page, /^اللغة/, "English");
    await askedAgain;
    await page.keyboard.press("Escape");

    await switchIn(page, LANGUAGES.en).click();
    await expect(page.getByRole("option")).toHaveText(LANGUAGES.en.roles);
    // The new language reloads the agency too; let that call end with the page.
    await page.unrouteAll({ behavior: "ignoreErrors" });
  });
});
