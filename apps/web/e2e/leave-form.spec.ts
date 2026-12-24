/* A form with unsaved work asks before it is left, and an untouched one doesn't. */
import ar from "../src/locales/ar/index";
import en from "../src/locales/en/index";
import { expectNoViolations } from "./support/accessibility";
import { agencyUrl, sessionFile } from "./support/environment";
import { expect, test } from "./support/fixtures";

for (const { agency, copy } of [
  { agency: "acme", copy: en },
  { agency: "beta", copy: ar as unknown as typeof en },
]) {
  test.describe(`leaving a form at ${agency}`, () => {
    test.use({ storageState: sessionFile(agency) });
    const { leaveForm, leave, stay, cancel } = copy.shared;
    const inquiry = copy.inquiries.builder;

    for (const { path, field, back, title } of [
      {
        path: "/content/new",
        field: copy.content.form.title,
        back: copy.content.backToContent,
        title: leaveForm.title,
      },
      {
        path: "/projects/new",
        field: copy.projects.form.title,
        back: copy.projects.backToList,
        title: leaveForm.title,
      },
      { path: "/inquiries/new", field: inquiry.title, back: cancel, title: inquiry.leave.title },
    ]) {
      test(`${path} asks only once something was typed`, async ({ page }) => {
        const leaving = () =>
          back === cancel
            ? page.getByRole("button", { name: back, exact: true }).click()
            : page.getByRole("link", { name: back }).click();
        const input = page.getByLabel(field, { exact: true });

        await page.goto(agencyUrl(agency, path));
        await input.focus();
        await input.blur();
        await leaving();
        await expect(page).not.toHaveURL(/\/new/);

        await page.goto(agencyUrl(agency, path));
        await input.fill("Half written");
        await leaving();
        const dialog = page.getByRole("alertdialog", { name: title });
        await expect(dialog).toBeVisible();
        await expectNoViolations(page);
        await dialog.getByRole("button", { name: stay }).click();
        await expect(input).toHaveValue("Half written");
        await leaving();
        await dialog.getByRole("button", { name: leave, exact: true }).click();
        await expect(page).not.toHaveURL(/\/new/);
      });
    }
  });
}
