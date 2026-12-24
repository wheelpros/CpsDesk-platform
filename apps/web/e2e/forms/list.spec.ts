import { expect, test } from "../support/fixtures";
import { agencyUrl } from "../support/environment";
import type { Page } from "@playwright/test";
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
  const { name, subdomain, m, shared, filtersLabel } = language;
  const { manager, client, openForms, find, card, button, answer } = journeysIn(language);

  /** The orders are a drop-down on a desktop and choices behind the filter icon on a phone. */
  const sortBy = async (page: Page, label: string) => {
    const dropDown = page.getByRole("combobox", { name: m.filters.sort, exact: true });
    if (await dropDown.isVisible()) {
      await dropDown.click();
      await page.getByRole("option", { name: label, exact: true }).click();
      return;
    }
    await button(page, filtersLabel).click();
    const filters = page.getByRole("dialog");
    await filters.getByText(label, { exact: true }).click();
    await filters.getByRole("button").last().click();
  };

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
        status.getByRole("button").filter({ hasText: m.heading.with_client }),
      ).toHaveAttribute("aria-pressed", "true");
      await expect(page.getByText(m.status.review, { exact: true })).toHaveCount(0);
      await button(page, shared.view.list).click();
      await expectFits(page);
      await page.reload();
      await expect(button(page, shared.view.list)).toHaveAttribute("aria-pressed", "true");
      await page.getByRole("searchbox").fill("no form is called this");
      await expect(page.getByText(m.empty.noMatch)).toBeVisible();
      await button(page, m.empty.clear).click();
      await find(page, title);
    });

    test("one list sorts by age and by title", async ({ page }) => {
      const tag = unique("Order");
      await signIn(page, subdomain, manager);
      for (const letter of ["B", "A", "C"]) {
        await sendForm(page, `${letter} ${tag}`, [{ title: null, questions: [question("Q?")] }]);
      }
      await openForms(page);
      await page.getByRole("searchbox").fill(tag);
      const expectOrder = async (letters: string[]) => {
        await expect(card(page, tag)).toHaveText(
          letters.map((letter) => new RegExp(`${letter} ${tag}`)),
        );
      };
      await sortBy(page, m.sort.newest);
      await expectOrder(["C", "A", "B"]);
      await sortBy(page, m.sort.title);
      await expectOrder(["A", "B", "C"]);
      await button(page, shared.view.list).click();
      await expectOrder(["A", "B", "C"]);
      await expectFits(page);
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
