import type { TestInfo } from "@playwright/test";
import { expect, test, type Page } from "../support/fixtures";
import { agencyUrl } from "../support/environment";
import {
  journeysIn,
  LANGUAGES,
  expectFits,
  signIn,
  unique,
  fill,
  isPhone,
  question,
  sendForm,
  type Copy,
} from "../support/forms";
import { expectNoViolations } from "../support/accessibility";

for (const language of LANGUAGES) {
  const { name, subdomain, m, shared } = language;
  const fixAlert = (page: Page) =>
    page.getByRole("alert").filter({ hasText: m.builder.fixSteps.split("{{")[0]!.trim() });
  const { manager, openForms, find, card, openMenu, button } = journeysIn(language);

  /** Picks an action from the form's three dots, or on a phone from the open form's action bar. */
  const chooseFor = async (page: Page, info: TestInfo, title: string, action: string) => {
    await openForms(page);
    await find(page, title);
    if (isPhone(info)) {
      await card(page, title).click();
      await page.getByRole("dialog").getByRole("button", { name: action, exact: true }).click();
      return;
    }
    await openMenu(page, title);
    await page.getByRole("menuitem", { name: action, exact: true }).click();
  };

  test.describe(`Forms in ${name}: build`, () => {
    test("a reviewer builds a form step by step and the client gets it", async ({ page }) => {
      const title = unique("Brand questionnaire");
      await signIn(page, subdomain, manager);
      await openForms(page);
      await expectFits(page);
      await page.getByRole("link", { name: m.new }).click();

      // Nothing is blocked silently: Continue marks the step and goes to what is missing.
      await button(page, m.builder.continue).click();
      await expect(page.getByText(m.check.client).first()).toBeVisible();
      await expect(fixAlert(page)).toContainText(m.builder.step.details);
      await expectFits(page);
      await page.getByRole("combobox", { name: m.builder.chooseClient }).click();
      await page.getByRole("option").first().click();
      // Continue takes the person to the name, still missing: nothing claims all is fixed.
      await button(page, m.builder.continue).click();
      await expect(page.getByLabel(m.builder.name)).toBeFocused();
      await expect(fixAlert(page)).toContainText(m.builder.step.details);
      await page.getByLabel(m.builder.name).fill(title);
      await button(page, m.builder.continue).click();

      // A new form starts with no question, only the four kinds of answer.
      await expect(page.getByText(m.builder.addFirst)).toBeVisible();
      await expectFits(page);
      const pick = (type: keyof Copy["type"]) =>
        page
          .getByRole("button")
          .filter({ hasText: m.type[type] })
          .filter({ hasText: m.typeHint[type] });
      await pick("text").click();
      await page.getByLabel(m.builder.questionText).fill("What is the product name?");
      await button(page, m.builder.done).click();
      await page.getByRole("button", { name: m.builder.addQuestion }).click();
      await pick("checklist").click();
      await page.getByLabel(m.builder.questionText).fill("Where should it run?");
      const option = (n: number) =>
        page.getByRole("textbox", { name: fill(m.builder.option, { number: n }) });
      await option(1).fill("Cairo");
      await option(2).fill("Cairo");
      await option(2).press("Tab");
      await page.getByLabel(m.builder.questionText).focus();
      await expect(page.getByText(/Cairo.*(already an option|موجود)/).first()).toBeVisible();
      await expectFits(page);
      await option(2).fill("Giza");
      await button(page, m.builder.done).click();

      // A question put in between, then moved into a section of its own.
      await page.getByRole("button", { name: m.builder.insertHere }).last().click();
      await pick("file").click();
      await page.getByLabel(m.builder.questionText).fill("Upload your logo");
      await button(page, m.builder.done).click();
      await page.getByRole("button", { name: m.builder.split }).click();
      await page.getByLabel(m.builder.sectionTitle).fill("Second part");
      await button(page, m.builder.continue).click();
      await expect(page.getByText(m.check.sectionEmpty).first()).toBeVisible();
      await pick("paragraph").click();
      await page.getByLabel(m.builder.questionText).fill("Anything else?");
      await page.getByRole("switch", { name: m.question.required }).click();
      await expectFits(page);

      await button(page, m.builder.continue).click();
      await expect(page.getByRole("heading", { level: 2, name: title })).toBeVisible();
      await expect(fixAlert(page)).toHaveCount(0);
      await expectFits(page);
      await button(page, m.builder.send).click();
      await expect(page.getByText(m.toast.sent)).toBeVisible();
      await find(page, title);
      await expect(card(page, title)).toContainText(m.status.with_client);
    });

    test("work left unsent is asked about, kept and brought back", async ({ page }) => {
      const title = unique("Half done");
      await signIn(page, subdomain, manager);
      await page.goto(agencyUrl(subdomain, "/forms/new"));
      await page.getByLabel(m.builder.name).fill(title);
      await page.getByRole("link", { name: m.builder.back }).click();
      const ask = page.getByRole("alertdialog", { name: m.leave.title });
      await expectNoViolations(page);
      await ask.getByRole("button", { name: shared.stay }).click();
      await expect(page.getByLabel(m.builder.name)).toHaveValue(title);
      await page.getByRole("link", { name: m.builder.back }).click();
      await ask.getByRole("button", { name: shared.leave }).click();
      await page.getByRole("link", { name: m.new }).click();
      await expect(page.getByText(m.builder.restored)).toBeVisible();
      await expect(page.getByLabel(m.builder.name)).toHaveValue(title);
      await button(page, m.builder.startOver).click();
      await expect(page.getByLabel(m.builder.name)).toHaveValue("");
    });

    test("a form is deleted once the word is typed", async ({ page }, info) => {
      const title = unique("Old questions");
      await signIn(page, subdomain, manager);
      await sendForm(page, title, [{ title: null, questions: [question("Still needed?")] }]);
      await chooseFor(page, info, title, m.action.delete);
      const dialog = page.getByRole("alertdialog", { name: m.delete.title });
      const submit = dialog.getByRole("button", { name: m.delete.submit });
      await expect(submit).toBeDisabled();
      await expectNoViolations(page);
      await dialog.getByRole("textbox").fill("DELETE");
      await submit.click();
      await expect(dialog).toBeHidden();
      await expect(page.getByRole("button", { name: title })).toHaveCount(0);
    });

    test("a form is withdrawn and sent again", async ({ page }, info) => {
      const title = unique("Opening hours");
      await signIn(page, subdomain, manager);
      const form = await sendForm(page, title, [
        { title: null, questions: [question("When do you open?")] },
      ]);
      await page.goto(agencyUrl(subdomain, `/forms?open=${form.id}`));
      await expectNoViolations(page);
      await expectFits(page);
      await expect(button(page, m.action.withdraw)).toHaveCount(isPhone(info) ? 1 : 0);
      await chooseFor(page, info, title, m.action.withdraw);
      await expectNoViolations(page);
      await page.getByRole("alertdialog").getByRole("button", { name: m.withdraw.submit }).click();
      await expect(page.getByText(m.toast.withdrawn)).toBeVisible();

      await page.goto(agencyUrl(subdomain, `/forms?open=${form.id}`));
      await page.getByRole("dialog").getByRole("button", { name: m.action.sendAgain }).click();
      await expect(page.getByLabel(m.builder.name)).toHaveValue(title);
      await page.getByRole("combobox", { name: m.builder.chooseClient }).click();
      await page.getByRole("option").first().click();
      await button(page, m.builder.continue).click();
      await button(page, m.builder.continue).click();
      await button(page, m.builder.send).click();
      await expect(page.getByText(m.toast.sent)).toBeVisible();
      await find(page, title);
    });
  });
}
