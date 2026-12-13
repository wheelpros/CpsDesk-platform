import { expectNoViolations } from "../support/accessibility";
import { expect, test } from "../support/fixtures";
import { sessionFile } from "../support/environment";
import { copy, LANGUAGES } from "./settings-copy";
import { openSection, uniqueName } from "./settings-pages";

for (const lang of LANGUAGES) {
  const m = copy[lang];
  test.describe(`Settings departments, ${lang}`, () => {
    test.use({ locale: lang, storageState: sessionFile(m.subdomain) });

    test("adds a department and archives it", async ({ page }, info) => {
      const name = uniqueName("Team", info.project.name);
      await openSection(page, m, m.departments);
      await page.getByLabel(m.newDepartment).fill(name);
      await page.getByRole("button", { name: m.add, exact: true }).click();
      await expect(page.getByText(m.departmentAdded)).toBeVisible();
      await expectNoViolations(page);
      await page.getByRole("button", { name: m.archive(name) }).click();
      await expect(page.getByText(m.archivedToast)).toBeVisible();
      await expect(page.getByRole("button", { name: m.archive(name) })).toHaveCount(0);
    });
  });
}
