import { expectNoViolations } from "../support/accessibility";
import { expect, test, type Page } from "../support/fixtures";
import { sessionFile } from "../support/environment";
import { copy, LANGUAGES, type Copy } from "./settings-copy";
import { openSection } from "./settings-pages";

async function chooseAnnouncements(page: Page, m: Copy, choice: string) {
  await page.getByRole("combobox", { name: m.sendAnnouncements, exact: true }).click();
  await page.getByRole("option", { name: choice, exact: true }).click();
}

for (const lang of LANGUAGES) {
  const m = copy[lang];
  test.describe(`Settings roles and permissions, ${lang}`, () => {
    test.use({ locale: lang, storageState: sessionFile(m.subdomain) });

    test("counts an unsaved role change and discards it", async ({ page, isMobile }) => {
      await openSection(page, m, m.permissions);
      // A phone shows one role at a time.
      if (isMobile) await page.getByRole("button", { name: m.adminRole, exact: true }).click();
      const toggle = page.getByRole("switch", { name: m.switchLabel, exact: true });
      const before = await toggle.getAttribute("aria-checked");
      await toggle.click();
      await expect(page.getByText(m.unsaved)).toBeVisible();
      await expectNoViolations(page);
      await page.getByRole("button", { name: m.discard }).click();
      await expect(toggle).toHaveAttribute("aria-checked", before!);
    });

    test("gives one person a permission their role lacks, then takes it back", async ({ page }) => {
      await openSection(page, m, m.permissions);
      await page.getByRole("tab", { name: m.byPerson }).click();
      await page.getByRole("combobox", { name: m.choosePerson }).click();
      await page.getByPlaceholder(m.searchPeople).fill(m.invitee);
      await page.getByRole("option", { name: m.invitee }).click();

      await chooseAnnouncements(page, m, m.allow);
      await expect(page.getByText(m.unsaved)).toBeVisible();
      await expectNoViolations(page);
      await page.getByRole("button", { name: m.saveChanges }).click();
      await expect(page.getByText(m.personSaved)).toBeVisible();

      await chooseAnnouncements(page, m, m.asRole);
      await page.getByRole("button", { name: m.saveChanges }).click();
      await expect(page.getByText(m.unsaved)).toHaveCount(0);
    });
  });
}
