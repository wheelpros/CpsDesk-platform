/* Windows with something typed in them ask before Escape throws it away. */
import ar from "../src/locales/ar/index";
import en from "../src/locales/en/index";
import { expectNoViolations } from "./support/accessibility";
import { agencyUrl, sessionFile } from "./support/environment";
import { expect, test } from "./support/fixtures";
import { unique } from "./support/portal";

for (const { agency, copy } of [
  { agency: "acme", copy: en },
  { agency: "beta", copy: ar as unknown as typeof en },
]) {
  const { leaveForm, leave, stay, cancel } = copy.shared;

  test.describe(`unsaved windows at ${agency}`, () => {
    test.use({ storageState: sessionFile(agency) });

    test("a booking link asks once something was typed", async ({ page }) => {
      await page.goto(agencyUrl(agency, "/appointments"));
      const open = page.getByRole("button", { name: copy.meetings.bookingLink });
      const window = page.getByRole("dialog", { name: copy.meetings.link.title });
      await open.click();
      await expect(window).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(window).toBeHidden();

      await open.click();
      const topic = window.getByLabel(copy.meetings.topic, { exact: true });
      await topic.fill("Half written");
      await page.keyboard.press("Escape");
      const question = page.getByRole("alertdialog", { name: leaveForm.title });
      await expect(question).toBeVisible();
      await expectNoViolations(page);
      await question.getByRole("button", { name: stay }).click();
      await expect(topic).toHaveValue("Half written");
      await page.keyboard.press("Escape");
      await question.getByRole("button", { name: leave, exact: true }).click();
      await expect(window).toBeHidden();
    });

    test("a team form left half written is brought back", async ({ page }) => {
      const title = unique("Team form");
      await page.goto(agencyUrl(agency, "/forms?team=true"));
      const create = page.getByRole("button", { name: copy.teamForms.new });
      await create.click();
      const name = page.getByLabel(copy.forms.builder.name, { exact: true });
      await name.fill(title);
      await page.getByRole("button", { name: cancel, exact: true }).click();
      await page
        .getByRole("alertdialog", { name: copy.forms.leave.title })
        .getByRole("button", { name: leave, exact: true })
        .click();
      await create.click();
      await expect(page.getByText(copy.forms.builder.restored)).toBeVisible();
      await expect(name).toHaveValue(title);
      await expectNoViolations(page);
      await page.getByRole("button", { name: copy.forms.builder.startOver }).click();
      await expect(name).toHaveValue("");
    });
  });
}
