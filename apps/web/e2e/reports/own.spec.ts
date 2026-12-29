import { directorOf } from "../support/environment";
import { expectHelpInside } from "../support/field-help";
import { expectFits, PNG, signIn, unique } from "../support/forms";
import { expect, test } from "../support/fixtures";
import { journeysIn, LANGUAGES } from "./support";

for (const language of LANGUAGES) {
  const { name, subdomain, m, shared } = language;
  const { button, chooseStatus, field, next, open, pickPerson } = journeysIn(language);

  test.describe(`Own reports in ${name}`, () => {
    test("a manager keeps a draft with a file, then sends it for review", async ({ page }) => {
      test.slow();
      const title = unique("My Monday");
      await signIn(page, subdomain, `account-manager@${subdomain}.test`);
      await open(page);
      await page.getByRole("link", { name: m.create }).first().click();

      // A draft needs a title, and nothing else.
      await button(page, m.form.saveDraft).click();
      await expect(page.getByText(m.form.titleRequired)).toBeVisible();
      await expect(page.getByText(m.form.reviewersRequired)).toHaveCount(0);
      await field(page, m.form.title).fill(title);
      await expectHelpInside(
        page.getByRole("combobox", { name: m.form.addReviewer }),
        m.form.reviewersHint,
      );
      await pickPerson(page, m.form.addReviewer, "director");
      await expectFits(page);
      await next(page);
      await field(page, m.activity.title).fill("Weekly calls");
      await chooseStatus(page, m.work.follow_up);
      await field(page, m.activity.outcome).fill("One client left");
      await expectFits(page);
      await next(page);
      await page
        .getByLabel(m.day.addFiles)
        .setInputFiles({ name: "board.png", mimeType: "image/png", buffer: PNG });
      await expect(page.getByText("board.png")).toBeVisible();
      await expectFits(page);
      await button(page, m.form.saveDraft).click();

      // The saved draft opens, with its file, and is listed under what needs them.
      await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
      await page.getByRole("tab", { name: m.details.tabs.endOfDay }).click();
      await expect(page.getByText(/board\.webp/)).toBeVisible();
      await open(page);
      await expect(page.getByRole("link", { name: title })).toBeVisible();
      await expectFits(page);

      // Leaving a changed form asks first; sending it doesn't.
      await page.getByRole("link", { name: title }).click();
      // The list stays up while the report opens, and its row has a menu of the same name.
      await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
      await page.getByRole("button", { name: title }).click();
      await page.getByRole("menuitem", { name: m.edit }).click();
      await field(page, m.form.title).fill(`${title} again`);
      await page.getByRole("link", { name: shared.cancel }).click();
      await page.getByRole("alertdialog").getByRole("button", { name: shared.stay }).click();
      await next(page);
      await next(page);
      await button(page, m.form.sendForReview).click();
      const dialog = page.getByRole("alertdialog");
      await expect(dialog.getByText("Weekly calls")).toBeVisible();
      await dialog.getByRole("button", { name: m.send.action }).click();
      await expect(page.getByText(m.send.done)).toBeVisible();
      await expect(page.getByText(m.stage.review).first()).toBeVisible();
      await expectFits(page);
    });

    test("a director keeps a template and loads it into a request", async ({ page }) => {
      const template = unique("Daily calls");
      await signIn(page, subdomain, directorOf(subdomain));
      await open(page, "?tab=templates");
      await page.getByRole("link", { name: m.templates.new }).first().click();
      await button(page, m.templates.save).click();
      await expect(page.getByText(m.templates.nameRequired)).toBeVisible();
      await field(page, m.templates.name).fill(template);
      await field(page, m.activity.title).fill("Call new leads");
      await expectFits(page);
      await button(page, m.templates.save).click();
      await expect(page).toHaveURL(/tab=templates/);
      await expect(page.getByRole("link", { name: template })).toBeVisible();
      await expectFits(page);

      // A new request always opens on its first step, whatever the address says.
      await open(page, "/request?step=activities");
      await field(page, m.form.title).fill(unique("From a template"));
      await pickPerson(page, m.form.addPerson, "admin");
      await next(page);
      await button(page, m.activity.loadTemplate).click();
      await page.getByRole("menuitem").filter({ hasText: template }).click();
      await expect(page.getByText("Call new leads")).toBeVisible();

      await open(page, "?tab=templates");
      await page.getByRole("button", { name: template }).click();
      await page.getByRole("menuitem", { name: m.templates.delete.action }).click();
      await page
        .getByRole("alertdialog")
        .getByRole("button", { name: m.templates.delete.action })
        .click();
      await expect(page.getByRole("link", { name: template })).toHaveCount(0);
    });
  });
}
