import { expect, test } from "../support/fixtures";
import { agencyUrl } from "../support/environment";
import {
  journeysIn,
  LANGUAGES,
  expectFits,
  signIn,
  unique,
  question,
  checklist,
  sendForm,
} from "../support/forms";
import { expectNoViolations } from "../support/accessibility";

for (const language of LANGUAGES) {
  const { name, subdomain, m, shared } = language;
  const { manager, client, openForms, find, button, answer } = journeysIn(language);

  test.describe(`Forms in ${name}: list`, () => {
    test("the ring and the filters narrow the list, and the list view is remembered", async ({
      page,
    }) => {
      const title = unique("Feedback");
      await signIn(page, subdomain, manager);
      await sendForm(page, title, [{ title: null, questions: [question("How was it?")] }]);
      await openForms(page);
      const status = page.getByRole("region", { name: m.summary.title });
      await status.getByRole("button").filter({ hasText: m.heading.with_client }).click();
      await expect(
        page.getByRole("heading", { level: 2, name: new RegExp(m.heading.with_client) }),
      ).toBeVisible();
      await button(page, shared.view.list).click();
      await expectFits(page);
      await page.reload();
      await expect(button(page, shared.view.list)).toHaveAttribute("aria-pressed", "true");
      await page.getByRole("searchbox").fill("no form is called this");
      await expect(page.getByText(m.empty.noMatch)).toBeVisible();
      await button(page, m.empty.clear).click();
      await find(page, title);
    });

    test("every screen is readable in the dark theme", async ({ page }) => {
      const title = unique("Dark");
      await page.emulateMedia({ colorScheme: "dark" });
      await signIn(page, subdomain, manager);
      const form = await sendForm(page, title, [
        { title: "One", questions: [question("First?"), checklist("Second?", ["a", "b"])] },
        { title: "Two", questions: [question("Third?", { required: false })] },
      ]);
      await openForms(page);
      await expectFits(page);
      await page.goto(agencyUrl(subdomain, `/forms?open=${form.id}`));
      await expect(page.getByRole("dialog")).toContainText("First?");
      await expectNoViolations(page);
      await page.goto(agencyUrl(subdomain, `/forms/${form.id}/edit`));
      await button(page, m.builder.continue).click();
      await page.getByRole("button").filter({ hasText: "Second?" }).click();
      await page.getByRole("textbox", { name: m.builder.questionText }).fill("");
      await button(page, m.builder.done).click();
      await expect(page.getByText(m.check.prompt)).toBeVisible();
      await expectFits(page);
      await page.getByRole("button", { name: m.builder.addSection }).click();
      await page.getByRole("link", { name: m.builder.back }).click();
      await page.getByRole("alertdialog").getByRole("button", { name: shared.leave }).click();

      await signIn(page, subdomain, client);
      await answer(page, form.id);
      await expectFits(page);
      await button(page, m.answer.start).click();
      await page.getByRole("textbox", { name: "First?" }).fill("Yes");
      await page.getByRole("checkbox", { name: "b" }).check();
      await expectFits(page);
      await button(page, m.answer.nextSection).click();
      await button(page, m.answer.review).click();
      await expectFits(page);
      await button(page, m.review.send).click();
      await expect(page.getByRole("heading", { name: m.sent.title })).toBeVisible();
      await expectFits(page);
    });
  });
}
