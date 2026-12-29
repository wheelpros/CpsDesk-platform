import ar from "../../src/locales/ar/index";
import en from "../../src/locales/en/index";
import { agencyUrl, sessionFile } from "../support/environment";
import { expect, test, type Page } from "../support/fixtures";
import { expectFits } from "../support/portal";

const isAppFile = (url: URL) => /\.(js|tsx?|json)$/.test(url.pathname);

/** What an open tab still has works; nothing more of the app arrives. */
const loseConnection = (page: Page) =>
  page.route(isAppFile, (route) => route.abort("internetdisconnected"));
const reconnect = (page: Page) => page.unroute(isAppFile);

test.describe("a page that is downloaded when it is opened", () => {
  test.use({ locale: "en", storageState: sessionFile("acme") });

  test("says so when it can't be, and opens on another try", async ({ page, isMobile }) => {
    await page.goto(agencyUrl("acme", "/"));
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(en.nav.dashboard);
    if (isMobile) await page.getByRole("button", { name: en.shell.openMenu }).click();

    await loseConnection(page);
    await page.getByRole("link", { name: en.nav.tracking }).click();
    await expect(page.getByRole("alert")).toHaveText(en.errors.loadFailed);
    await expect(page).toHaveURL(agencyUrl("acme", "/tracking"));
    await expectFits(page);

    await reconnect(page);
    await page.getByRole("button", { name: en.shared.tryAgain }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(en.nav.tracking);
  });
});

test.describe("a language that is downloaded when it is chosen", () => {
  test.use({ locale: "en", reducedMotion: "reduce" });

  test("keeps the current one when it can't be, and says so", async ({ page }) => {
    await page.goto(agencyUrl("acme", "/forgot-password"));
    const arabic = async () => {
      await page.getByTitle(en.preferences.language, { exact: true }).click();
      await page.getByRole("menuitemradio", { name: "العربية", exact: true }).click();
    };
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(en.auth.forgotTitle);

    await loseConnection(page);
    await arabic();
    await expect(page.getByText(en.errors.network)).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("lang", "en");

    await reconnect(page);
    await arabic();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(ar.auth.forgotTitle);
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  });
});
