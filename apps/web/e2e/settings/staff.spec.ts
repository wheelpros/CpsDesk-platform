import { expectNoViolations } from "../support/accessibility";
import { expect, test } from "../support/fixtures";
import { sessionFile } from "../support/environment";
import { copy, LANGUAGES } from "./settings-copy";
import { openSection, uniqueName } from "./settings-pages";

for (const lang of LANGUAGES) {
  const m = copy[lang];
  test.describe(`Settings staff, ${lang}`, () => {
    test.use({ locale: lang, storageState: sessionFile(m.subdomain) });

    test("invites someone, finds them, then deactivates them", async ({ page }, info) => {
      const name = uniqueName("Staff", info.project.name);
      const email = `${name.split(" ").join("-").toLowerCase()}@${m.subdomain}.test`;
      await openSection(page, m, m.staff);
      await expectNoViolations(page);

      await page.getByRole("button", { name: m.invite }).click();
      const dialog = page.getByRole("dialog");
      await dialog.getByLabel(m.fullName).fill(name);
      await dialog.getByLabel(m.workEmail).fill(email);
      await expectNoViolations(page);
      await dialog.getByRole("button", { name: m.send }).click();
      await expect(page.getByText(m.invited)).toBeVisible();

      await page.getByPlaceholder(m.search).fill(name);
      const row = page
        .locator("tr, li")
        .filter({ hasText: name })
        .filter({ hasText: m.invitedBadge });
      await expect(row.first()).toBeVisible();
      await page.getByRole("button", { name: m.actionsFor(name) }).click();
      await page.getByRole("menuitem", { name: m.deactivate }).click();
      await page.getByRole("alertdialog").getByRole("button", { name: m.deactivate }).click();
      await expect(page.getByText(m.deactivated)).toBeVisible();
    });
  });
}
