import { expectNoViolations } from "../support/accessibility";
import { expect, test, type Page } from "../support/fixtures";
import { sessionFile } from "../support/environment";
import { copy, LANGUAGES, type Copy } from "./settings-copy";
import { openSection } from "./settings-pages";

async function chooseAnnouncements(page: Page, m: Copy, choice: string) {
  const area = page.getByRole("button", { name: m.notificationsArea, exact: true });
  if ((await area.getAttribute("aria-expanded")) === "false") await area.click();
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
      await expect(toggle).toHaveCount(0);
      await page
        .getByRole("button", { name: m.notificationsArea, exact: true, expanded: false })
        .click();
      const before = await toggle.getAttribute("aria-checked");
      await toggle.click();
      await expect(page.getByText(m.unsaved)).toBeVisible();
      await expectNoViolations(page);

      // Neither the other tab nor another page drops the change without asking.
      const question = page.getByRole("alertdialog");
      await page.getByRole("tab", { name: m.byPerson }).click();
      await question.getByRole("button", { name: m.stay }).click();
      await page.getByRole("link", { name: m.backToSettings }).click();
      await question.getByRole("button", { name: m.stay }).click();
      await expect(page.getByText(m.unsaved)).toBeVisible();

      await page.getByRole("button", { name: m.discard }).click();
      await expect(toggle).toHaveAttribute("aria-checked", before!);
    });

    test("finds a permission by name and opens its area", async ({ page }) => {
      await openSection(page, m, m.permissions);
      await page.getByRole("searchbox", { name: m.searchPermissions }).fill(m.announcementsWord);
      await expect(page.locator("mark").first()).toHaveText(m.announcementsWord);
      await expect(
        page.getByRole("button", { name: m.notificationsArea, exact: true, expanded: true }),
      ).toBeVisible();
      await expectNoViolations(page);
      await page.getByRole("searchbox", { name: m.searchPermissions }).fill("zzzz");
      await expect(page.getByText(m.noPermission)).toBeVisible();
    });

    test("gives one person a permission their role lacks, then takes it back", async ({
      page,
      isMobile,
    }) => {
      // Each project takes its own person, so desktop and phone never save over each other.
      const person = isMobile ? m.superAdmin : m.invitee;
      await openSection(page, m, m.permissions);
      await page.getByRole("tab", { name: m.byPerson }).click();
      await page.getByRole("combobox", { name: m.choosePerson }).click();
      await page.getByPlaceholder(m.searchPeople).fill(person);
      await page.getByRole("option", { name: person }).click();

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
