import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "../support/fixtures";
import { agencyUrl, DEMO_PASSWORD, sessionFile } from "../support/environment";
import { pickLanguage } from "../support/language-menu";

/*
 * The app shell on both screen sizes and in both languages: Acme reads in
 * English, Beta in Arabic. The desktop project is 1280px wide (full sidebar),
 * the phone project a Pixel 7 (drawer).
 */

const LANGS = {
  en: {
    subdomain: "acme",
    dashboard: "Dashboard",
    openMenu: "Open menu",
    collapse: "Collapse sidebar",
    expand: "Expand sidebar",
    signOut: "Sign out",
    profile: "Profile",
    profileTitle: "Profile & Settings",
    director: "Acme Director",
    client: "Northwind Owner",
    light: "Light",
    dark: "Dark",
    language: "Language",
    otherLanguage: "العربية",
    otherDir: "rtl",
  },
  ar: {
    subdomain: "beta",
    dashboard: "لوحة التحكم",
    openMenu: "فتح القائمة",
    collapse: "طي القائمة",
    expand: "توسيع القائمة",
    signOut: "تسجيل الخروج",
    profile: "الملف الشخصي",
    profileTitle: "الملف الشخصي والإعدادات",
    director: "مدير بيتا",
    client: "صاحب مطاعم الواحة",
    light: "فاتح",
    dark: "داكن",
    language: "اللغة",
    otherLanguage: "English",
    otherDir: "ltr",
  },
} as const;

const isPhone = (page: Page) => (page.viewportSize()?.width ?? 0) <= 768;

const mainMenu = (page: Page) =>
  page.getByRole("navigation", { name: /^(Main|القائمة الرئيسية)$/ });

async function openMenuOnPhone(page: Page, lang: keyof typeof LANGS) {
  if (isPhone(page)) await page.getByRole("button", { name: LANGS[lang].openMenu }).click();
}

/** The account sits at the foot of the sidebar, or at the end of the top bar on a phone. */
async function openAccountMenu(page: Page, name: string) {
  await page.getByRole("button", { name }).click();
  await expect(page.getByRole("menu")).toBeVisible();
}

const html = (page: Page) => page.locator("html");

async function signInAs(page: Page, subdomain: string, role: string, landing: string) {
  await page.goto(agencyUrl(subdomain, "/sign-in"));
  await page.locator("input[type=email]").fill(`${role}@${subdomain}.test`);
  await page.locator("input[type=password]").fill(DEMO_PASSWORD);
  await page.locator("button[type=submit]").click();
  await expect(page.getByRole("heading", { level: 1, name: landing })).toBeVisible();
}

async function expectNoViolations(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(results.violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
}

for (const lang of ["en", "ar"] as const) {
  const L = LANGS[lang];

  test.describe(`${lang} as the Director`, () => {
    test.use({ storageState: sessionFile(L.subdomain) });

    test("the sidebar sits on the reading side", async ({ page }) => {
      await page.goto(agencyUrl(L.subdomain));
      await openMenuOnPhone(page, lang);
      const panel = isPhone(page) ? page.getByRole("dialog") : page.locator("aside");
      await expect(panel).toBeVisible();
      // The drawer slides in; wait for it to settle before measuring.
      await expect(async () => {
        const box = (await panel.boundingBox())!;
        const width = page.viewportSize()!.width;
        if (lang === "en") expect(box.x).toBeLessThan(1);
        else expect(Math.abs(box.x + box.width - width)).toBeLessThan(1);
      }).toPass();
    });

    test("shows all 13 staff pages, with the current one marked", async ({ page }) => {
      await page.goto(agencyUrl(L.subdomain, "/projects"));
      await openMenuOnPhone(page, lang);
      await expect(mainMenu(page).getByRole("link")).toHaveCount(13);
      await expect(mainMenu(page).locator('[aria-current="page"]')).toHaveAttribute(
        "href",
        "/projects",
      );
    });

    test("theme and language switch from the account menu, at once and for good", async ({
      page,
    }) => {
      await page.goto(agencyUrl(L.subdomain));
      await openAccountMenu(page, L.director);
      await page.getByRole("menuitemradio", { name: L.dark }).click();
      await expect(html(page)).toHaveClass(/\bdark\b/);
      // A pick leaves the menu open, so both can be set in one go.
      await expect(page.getByRole("menuitemradio", { name: L.dark })).toHaveAttribute(
        "aria-checked",
        "true",
      );
      await pickLanguage(page, new RegExp(`^${L.language}`), L.otherLanguage);
      await expect(html(page)).toHaveAttribute("dir", L.otherDir);
      await expect(page.getByRole("menu").first()).toBeVisible();

      await page.reload();
      await expect(html(page)).toHaveClass(/\bdark\b/);
      await expect(html(page)).toHaveAttribute("dir", L.otherDir);
    });

    test("the language and theme are no longer in the sidebar head or the top bar", async ({
      page,
    }) => {
      await page.goto(agencyUrl(L.subdomain));
      await expect(page.getByRole("button", { name: new RegExp(`^${L.language}`) })).toHaveCount(0);
    });

    test("staff can open their profile from the account menu", async ({ page }) => {
      await page.goto(agencyUrl(L.subdomain));
      await openAccountMenu(page, L.director);
      await expect(page.getByRole("menuitem", { name: L.profile })).toBeVisible();
      await expect(
        page.getByRole("menuitem", { name: new RegExp(`^${L.language}`) }),
      ).toBeVisible();
      await expect(page.getByRole("menuitem", { name: L.signOut })).toBeVisible();
      await page.getByRole("menuitem", { name: L.profile }).click();
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(L.profileTitle);
      await expect(page.locator('input[type="file"]')).toHaveCount(1);
    });

    test("meets WCAG 2.1 AA with the account menu open", async ({ page }) => {
      await page.goto(agencyUrl(L.subdomain));
      await openAccountMenu(page, L.director);
      await expectNoViolations(page);
    });

    test.describe("on a device that prefers dark", () => {
      test.use({ colorScheme: "dark" });

      test("System follows the device and meets WCAG 2.1 AA", async ({ page }) => {
        await page.goto(agencyUrl(L.subdomain));
        await expect(html(page)).toHaveClass(/\bdark\b/);
        await openAccountMenu(page, L.director);
        await expectNoViolations(page);
      });

      test("an explicit Light wins over the device, without a reload", async ({ page }) => {
        await page.goto(agencyUrl(L.subdomain));
        await openAccountMenu(page, L.director);
        await page.getByRole("menuitemradio", { name: L.light }).click();
        await expect(html(page)).not.toHaveClass(/\bdark\b/);
        await page.reload();
        await expect(html(page)).not.toHaveClass(/\bdark\b/);
        await expect(html(page)).toHaveCSS("color-scheme", "light");
      });
    });

    test.describe("desktop", () => {
      test.skip(({ isMobile }) => isMobile, "the sidebar collapses on wide screens only");

      test("collapsing to a rail is remembered", async ({ page }) => {
        await page.goto(agencyUrl(L.subdomain));
        const aside = page.locator("aside");
        await expect(aside).toHaveAttribute("data-mode", "full");
        await page.getByRole("button", { name: L.collapse }).click();
        await expect(aside).toHaveAttribute("data-mode", "rail");
        await page.reload();
        await expect(aside).toHaveAttribute("data-mode", "rail");
        await expect.poll(async () => (await aside.boundingBox())?.width).toBe(78);
        await expectNoViolations(page);
        await page.getByRole("button", { name: L.expand }).click();
        await expect(aside).toHaveAttribute("data-mode", "full");
      });

      test("between 769 and 950px it is a rail with tooltips", async ({ page }) => {
        await page.setViewportSize({ width: 900, height: 800 });
        await page.goto(agencyUrl(L.subdomain));
        await expect(page.locator("aside")).toHaveAttribute("data-mode", "rail");
        await expect(page.getByRole("button", { name: L.collapse })).toHaveCount(0);
        await mainMenu(page).getByRole("link").first().hover();
        await expect(page.getByRole("tooltip")).toHaveText(L.dashboard);
      });
    });

    test.describe("phone", () => {
      test.skip(({ isMobile }) => !isMobile, "the drawer is for phones");

      test("the drawer opens, closes with Escape and gives focus back", async ({ page }) => {
        await page.goto(agencyUrl(L.subdomain));
        const menuButton = page.getByRole("button", { name: L.openMenu });
        // The bar holds the menu and the account; the page's own heading names it.
        const bar = page.getByRole("banner");
        await expect(bar.getByRole("button", { name: L.director })).toBeVisible();
        await expect(bar).not.toContainText(L.dashboard);
        await menuButton.click();
        await expect(page.getByRole("dialog")).toBeVisible();
        // The open dialog hides the rest of the page from the accessibility tree.
        // With unread notices, the label goes on to count them.
        await expect(page.locator(`button[aria-label^="${L.openMenu}"]`)).toHaveAttribute(
          "aria-expanded",
          "true",
        );
        await expectNoViolations(page);
        await page.keyboard.press("Escape");
        await expect(page.getByRole("dialog")).toHaveCount(0);
        await expect(menuButton).toBeFocused();
      });

      test("choosing a page closes the drawer", async ({ page }) => {
        await page.goto(agencyUrl(L.subdomain));
        await openMenuOnPhone(page, lang);
        const files = mainMenu(page).getByRole("link").nth(6);
        const href = (await files.getAttribute("href"))!;
        await files.click();
        await expect(page.getByRole("dialog")).toHaveCount(0);
        await expect(page).toHaveURL(agencyUrl(L.subdomain, href));
      });
    });
  });

  test.describe(`${lang} as a client`, () => {
    test.beforeEach(async ({ page }) => {
      await signInAs(page, L.subdomain, "client", L.dashboard);
    });

    test("shows the 8 client pages and Profile in the account menu", async ({ page }) => {
      await openMenuOnPhone(page, lang);
      await expect(mainMenu(page).getByRole("link")).toHaveCount(8);
      if (isPhone(page)) await page.keyboard.press("Escape");
      await openAccountMenu(page, L.client);
      // Profile, the language row and Sign out.
      await expect(page.getByRole("menuitem")).toHaveCount(3);
      await page.getByRole("menuitem", { name: L.profile }).click();
      await expect(page).toHaveURL(agencyUrl(L.subdomain, "/profile"));
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(L.profileTitle);
    });

    test("a page not rebuilt yet says it is coming", async ({ page }) => {
      await page.goto(agencyUrl(L.subdomain, "/help"));
      await expect(page.getByRole("heading", { level: 2 })).toHaveText(
        lang === "en" ? "Coming soon" : "قريبًا",
      );
      await expectNoViolations(page);
    });

    test("a staff page's URL sends the client to their dashboard", async ({ page }) => {
      await page.goto(agencyUrl(L.subdomain, "/settings"));
      await expect(page).toHaveURL(agencyUrl(L.subdomain, "/"));
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(L.dashboard);
    });

    test("meets WCAG 2.1 AA", async ({ page }) => {
      await openMenuOnPhone(page, lang);
      await expect(mainMenu(page)).toBeVisible();
      await expectNoViolations(page);
    });
  });
}

test.describe("menu per role", () => {
  for (const [role, count] of [
    ["super-admin", 11],
    ["admin", 9],
  ] as const) {
    test(`the ${role} sees ${count} pages`, async ({ page }) => {
      await signInAs(page, "acme", role, "Dashboard");
      await openMenuOnPhone(page, "en");
      await expect(mainMenu(page).getByRole("link")).toHaveCount(count);
    });
  }

  test("an Admin who opens Tracking by its URL is sent to their first page", async ({ page }) => {
    await signInAs(page, "acme", "admin", "Dashboard");
    await page.goto(agencyUrl("acme", "/tracking"));
    await expect(page).toHaveURL(agencyUrl("acme", "/"));
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Dashboard");
  });
});
