import { agencyUrl } from "../support/environment";
import { expect, test } from "../support/fixtures";
import { expectFits, fill, rowAction, signIn, unique } from "../support/portal";
import { journeysIn, LANGUAGES, PDF } from "./support";

const isolated = (text: string) => `\u2068${text}\u2069`;

for (const language of LANGUAGES) {
  const { name, subdomain, m, shared } = language;
  const {
    button,
    card,
    client,
    director,
    draft,
    expectStep,
    field,
    find,
    manager,
    menuOf,
    openContracts,
    part,
    pickClient,
    pickToday,
  } = journeysIn(language);

  test.describe(`Contract PDFs and templates in ${name}`, () => {
    test("a contract signed on paper is kept, for the client too, and can be deleted", async ({
      page,
    }) => {
      const title = unique("Paper");
      await signIn(page, subdomain, director);
      await openContracts(page);
      await button(page, m.upload.title).click();
      const dialog = page.getByRole("dialog", { name: m.upload.title });
      await dialog.getByRole("radio", { name: m.upload.paper.title }).check();
      await dialog.getByRole("button", { name: m.upload.add }).click();
      await expect(dialog.getByText(m.upload.required)).toBeVisible();
      await expectFits(page);
      await pickClient(page);
      await field(page, m.title).fill(title);
      await pickToday(page, m.startsOn);
      await page.getByRole("button", { name: m.endsOn }).click();
      await page.getByRole("button", { name: /next month|الشهر التالي/i }).click();
      await page.getByRole("gridcell").filter({ hasText: /^15$/ }).getByRole("button").click();
      const file = dialog.locator("input[type=file]");
      await file.setInputFiles({ ...PDF, buffer: Buffer.from("not a PDF at all") });
      await expect(dialog.getByText(m.upload.wrongType)).toBeVisible();
      await file.setInputFiles({ ...PDF, buffer: Buffer.from("%PDF-1.7 cut off") });
      await expect(dialog.getByText(m.upload.unreadable)).toBeVisible();
      await expectFits(page);
      await file.setInputFiles(PDF);
      await expect(dialog.getByText(PDF.name)).toBeVisible();
      await expect(dialog.getByText(m.upload.unreadable)).toHaveCount(0);
      await dialog.getByRole("button", { name: m.upload.add }).click();
      await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
      await expect(page.getByText(m.page.onPaper)).toBeVisible();
      await expectFits(page);

      const corrected = unique("Paper, corrected");
      await button(page, m.correct.action).click();
      const details = page.getByRole("dialog", { name: m.correct.action });
      await field(page, m.title).fill("");
      await button(page, shared.save).click();
      await expect(details.getByText(m.form.writeThis)).toBeVisible();
      await field(page, m.title).fill(corrected);
      await field(page, m.value).fill("SAR 9,000");
      await expectFits(page);
      await button(page, shared.save).click();
      await expect(page.getByRole("heading", { level: 1, name: corrected })).toBeVisible();
      await expect(details).toHaveCount(0);
      await expect(page.getByText("SAR 9,000").first()).toBeVisible();

      await signIn(page, subdomain, client);
      await openContracts(page);
      await find(page, corrected);
      await expect(card(page, corrected)).toContainText(m.card.onPaper);

      await signIn(page, subdomain, director);
      await openContracts(page);
      await find(page, corrected);
      await menuOf(page, corrected).click();
      await rowAction(page, m.delete.paper.action).click();
      const question = page.getByRole("alertdialog");
      await question.getByRole("textbox").fill("DELETE");
      await expectFits(page);
      await question.getByRole("button", { name: m.delete.paper.action }).click();
      await expect(page.getByText(shared.filters.noMatch)).toBeVisible();
    });

    test("a ready-made template is changed, saved and used", async ({ page }) => {
      const saved = unique("Our service");
      await signIn(page, subdomain, director);
      await openContracts(page);
      await button(page, m.templates.title).click();
      await expect(page.getByRole("dialog", { name: m.templates.title })).toBeVisible();
      await expectFits(page);
      const starter = isolated(m.templates.starters.service);
      await page
        .getByRole("link", { name: fill(m.templates.editNamed, { name: starter }) })
        .click();
      await field(page, m.templates.name).fill(saved);
      await part(page, "price").fill("SAR 6,500 a month");
      await expectFits(page);
      await button(page, m.templates.save).click();
      await expect(page.getByText(m.toast.templateSaved)).toBeVisible();

      await openContracts(page);
      await button(page, m.templates.title).click();
      await page
        .getByRole("link", { name: fill(m.templates.useNamed, { name: isolated(saved) }) })
        .click();
      await expectStep(page, "client");
      await pickClient(page);
      await button(page, shared.steps.next).click();
      await expectStep(page, "name");
      await page.goto(page.url().replace("step=name", "step=money"));
      await expect(part(page, "price")).toHaveValue("SAR 6,500 a month");

      await openContracts(page);
      await button(page, m.templates.title).click();
      await page
        .getByRole("link", { name: fill(m.templates.editNamed, { name: isolated(saved) }) })
        .click();
      await button(page, m.templates.delete.action).click();
      const question = page.getByRole("alertdialog", { name: m.templates.delete.title });
      await question.getByRole("textbox").fill("DELETE");
      await question.getByRole("button", { name: m.templates.delete.action }).click();
      await expect(
        page.getByText(fill(m.templates.delete.done, { name: isolated(saved) })),
      ).toBeVisible();
    });

    test("staff who may not create contracts only read them", async ({ page }) => {
      const title = unique("Read only");
      await signIn(page, subdomain, director);
      await draft(page, title);
      await signIn(page, subdomain, manager);
      await openContracts(page);
      await find(page, title);
      await expect(page.getByRole("link", { name: m.new })).toHaveCount(0);
      await expect(button(page, m.upload.title)).toHaveCount(0);
      await expectFits(page);
      await page.goto(agencyUrl(subdomain, "/documents/contracts/new"));
      await expect(page.getByRole("combobox", { name: m.client.label })).toHaveCount(0);
    });

    test("a contract opened while its search is still settling stays open", async ({ page }) => {
      const title = unique("Quick");
      await signIn(page, subdomain, director);
      await draft(page, title);
      await openContracts(page);
      await expect(card(page, title)).toBeVisible();
      await page.getByRole("searchbox").first().fill(title);
      await card(page, title).getByRole("link", { name: title }).click();
      const heading = page.getByRole("heading", { level: 1, name: title });
      await expect(heading).toBeVisible();
      // Longer than the search waits before it is handed over.
      await page.waitForTimeout(1000);
      await expect(heading).toBeVisible();
    });
  });
}
