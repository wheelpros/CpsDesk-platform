import ar from "../src/locales/ar/index";
import en from "../src/locales/en/index";
import { agencyUrl, directorOf } from "./support/environment";
import { expectFits, isPhone, signIn } from "./support/forms";
import { expect, test } from "./support/fixtures";

type Copy = typeof en;

const LANGUAGES = [
  { name: "English", subdomain: "acme", m: en },
  { name: "Arabic", subdomain: "beta", m: ar as unknown as Copy },
] as const;

/** The sentence a sign-in reads as, with the name left to match anything. */
const signedIn = (m: Copy) =>
  new RegExp(m.tracking.sentence.auth.signed_in.replace(/<who>\{\{who\}\}<\/who>/, ".+"));

for (const { name, subdomain, m } of LANGUAGES) {
  const tr = m.tracking;

  test.describe(`Tracking in ${name}`, () => {
    test.beforeEach(async ({ page }) => {
      await signIn(page, subdomain, directorOf(subdomain));
      await page.goto(agencyUrl(subdomain, "/tracking"));
      await expect(page.getByRole("heading", { level: 1, name: tr.title })).toBeVisible();
    });

    test("lists the director's sign-in and shows its details", async ({ page }, info) => {
      const list = page.getByRole("region", { name: tr.listLabel });
      await expect(list.getByRole("heading", { name: tr.days.today })).toBeVisible();
      await expect(list.getByText(signedIn(m)).first()).toBeVisible();
      await expectFits(page);

      if (isPhone(info)) {
        await list
          .getByRole("button", { name: signedIn(m) })
          .first()
          .click();
        const sheet = page.getByRole("dialog");
        await expect(sheet.getByText(tr.nothing)).toBeVisible();
        await expect(sheet.getByText(tr.areas.account)).toBeVisible();
        await expectFits(page);
        await page.keyboard.press("Escape");
        await expect(sheet).toBeHidden();
      } else {
        await list.getByRole("button", { name: tr.open }).first().click();
        // Its name turns to Hide details once open.
        await expect(list.getByRole("button", { name: tr.close })).toHaveAttribute(
          "aria-expanded",
          "true",
        );
        await expect(list.getByText(tr.nothing).first()).toBeVisible();
        await expectFits(page);
      }
    });

    test("filters by area, keeps the filter in the address, and clears a search that finds nothing", async ({
      page,
    }, info) => {
      if (isPhone(info)) {
        await page.getByRole("button", { name: m.shared.filters.label }).click();
        await expectFits(page);
      }
      await page.getByRole("combobox", { name: tr.filters.area }).click();
      await page.getByRole("option", { name: tr.areas.account }).click();
      await expect(page).toHaveURL(/area=account/);
      if (isPhone(info)) await page.keyboard.press("Escape");
      await expect(page.getByText(signedIn(m)).first()).toBeVisible();

      await page.reload();
      await expect(page.getByText(signedIn(m)).first()).toBeVisible();
      await expect(page).toHaveURL(/area=account/);

      const searchLabel = isPhone(info) ? tr.filters.searchShort : tr.filters.search;
      await page.getByRole("searchbox", { name: searchLabel }).fill("zz-nothing-matches-zz");
      await expect(page.getByRole("heading", { name: tr.noMatch.title })).toBeVisible();
      await expectFits(page);
      await page.getByRole("button", { name: tr.filters.clear }).last().click();
      await expect(page).not.toHaveURL(/area=/);
      await expect(page.getByText(signedIn(m)).first()).toBeVisible();
    });
  });
}
