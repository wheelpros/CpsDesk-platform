import ar from "../src/locales/ar/index";
import en from "../src/locales/en/index";
import { expectNoViolations } from "./support/accessibility";
import { agencyUrl, browseLikeAgencyVisitors, directorOf } from "./support/environment";
import { expectHelpInside } from "./support/field-help";
import { expectFits, fill, signIn, unique } from "./support/forms";
import { expect, test, type Page } from "./support/fixtures";

type Copy = typeof en.inquiries;

const LANGUAGES = [
  { name: "English", subdomain: "acme", m: en.inquiries, shared: en.shared },
  {
    name: "Arabic",
    subdomain: "beta",
    m: ar.inquiries as unknown as Copy,
    shared: ar.shared as unknown as typeof en.shared,
  },
] as const;

/** A person takes longer than the server's minimum to fill a form in; so does this test. */
const READING_TIME_MS = 3200;

for (const { name, subdomain, m, shared } of LANGUAGES) {
  const b = m.builder;
  const next = (page: Page) =>
    page.getByRole("button", { name: shared.steps.next, exact: true }).click();
  const field = (page: Page, label: string) => page.getByLabel(label, { exact: true });

  test.describe(`Inquiries in ${name}`, () => {
    test("a director builds an inquiry, a visitor answers it, and the lead is followed up", async ({
      page,
      browser,
    }) => {
      // Four builder steps, a visitor and the follow-up, with accessibility checks along the way.
      test.slow();
      const title = unique("Free audit");
      await signIn(page, subdomain, directorOf(subdomain));
      await page.goto(agencyUrl(subdomain, "/inquiries"));
      await page.getByRole("link", { name: m.new }).first().click();

      // Details: moving on with no title marks the step and says what is missing.
      await expectFits(page);
      await expectHelpInside(field(page, b.intro), b.introHint);
      await expectHelpInside(field(page, b.slug), b.slugHint);
      await next(page);
      await expect(page.getByText(b.errors.title)).toBeVisible();
      await field(page, b.title).fill(title);
      await expect(field(page, b.slug)).toHaveValue(/^free-audit-/);
      await next(page);

      // Questions: contact needs an email or a phone, and a checklist needs filled choices.
      await expect(page.getByRole("heading", { name: b.steps.questions.title })).toBeVisible();
      await expectHelpInside(field(page, b.thankYou), b.thankYouHint);
      const offButtons = page.getByRole("button", { name: b.contact.rules.off });
      await offButtons.first().click();
      await offButtons.last().click();
      await expect(page.getByText(b.errors.contact)).toBeVisible();
      await page.getByRole("button", { name: b.contact.rules.required }).first().click();
      await expect(page.getByText(b.errors.contact)).toHaveCount(0);
      await field(page, fill(b.questions.prompt, { number: 1 })).fill("Company");
      await page.getByRole("button", { name: b.questions.add.checklist }).click();
      await field(page, fill(b.questions.prompt, { number: 2 })).fill("Goals");
      await field(page, fill(b.options.option, { number: 1 })).fill("Sales");
      await field(page, fill(b.options.option, { number: 2 })).fill("Sales");
      await next(page);
      await expect(page.getByText(b.errors.optionTwice)).toBeVisible();
      await field(page, fill(b.options.option, { number: 2 })).fill("Brand");
      await expectFits(page);
      await next(page);

      // Settings: someone follows the leads up.
      await expectHelpInside(field(page, b.reference), b.referenceHint);
      await expectHelpInside(field(page, b.closesOn), b.closesOnHint);
      await page.getByRole("combobox", { name: b.owner }).click();
      await page.getByRole("option").first().click();
      await expectFits(page);
      await next(page);

      // Preview, then create.
      await expect(page.getByText(b.preview.nothingSent)).toBeVisible();
      await expectFits(page);
      await page.getByRole("button", { name: b.create }).click();
      // The toast isolates the name, so the check reads the name and the words around it apart.
      const after = b.created.replace("{{name}}", "").trim();
      await expect(page.getByText(title).and(page.getByText(after))).toBeVisible();
      await expect(page).toHaveURL(/\/inquiries\/[0-9a-f-]{36}/);
      await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
      const link = await page
        .getByText(/\/i\/free-audit-/)
        .first()
        .innerText();

      // A visitor with no account answers it.
      const visit = await browser.newContext();
      await browseLikeAgencyVisitors(visit);
      const visitor = await visit.newPage();
      await visitor.goto(link.trim());
      await expect(visitor.getByRole("heading", { level: 1, name: title })).toBeVisible();
      await visitor.getByRole("button", { name: m.answer.send }).click();
      await expect(visitor.getByText(m.answer.errors.required).first()).toBeVisible();
      await expect(visitor.getByText(m.answer.errors.pickOne)).toHaveCount(0);
      await expectFits(visitor);
      await visitor.getByLabel(m.answer.name, { exact: true }).fill("Mona Adel");
      await visitor.getByLabel(m.answer.email, { exact: true }).fill("mona@");
      await visitor.getByRole("button", { name: m.answer.send }).click();
      await expect(visitor.getByText(m.answer.errors.email)).toBeVisible();
      await visitor.getByLabel(m.answer.email, { exact: true }).fill("mona@example.com");
      await visitor.getByLabel("Company", { exact: true }).fill("Acme");
      await visitor.getByText("Brand", { exact: true }).click();
      await visitor.waitForTimeout(READING_TIME_MS);
      await visitor.getByRole("button", { name: m.answer.send }).click();
      await expect(visitor.getByRole("heading", { name: m.answer.sent })).toBeVisible();
      await expectNoViolations(visitor);
      await visit.close();

      // The lead is on the inquiry: open it, mark it contacted and leave a note.
      const read = page.waitForResponse(
        (response) => response.url().endsWith("/read") && response.request().method() === "POST",
      );
      await page.reload();
      expect((await read).status()).toBe(204);
      await page
        .getByRole("button", { name: fill(m.lead.openNamed, { name: "Mona Adel" }) })
        .click();
      const sheet = page.getByRole("dialog");
      await expect(sheet.getByText("Acme")).toBeVisible();
      await sheet.getByRole("button", { name: m.leadStatus.contacted, exact: true }).click();
      await expect(page.getByText(m.lead.statusSaved)).toBeVisible();
      await sheet.getByLabel(m.lead.newNote, { exact: true }).fill("Called, sending a proposal.");
      await sheet.getByRole("button", { name: m.lead.addNote }).click();
      await expect(page.getByText(m.lead.noteAdded)).toBeVisible();
      await expectFits(page);
    });
  });
}
