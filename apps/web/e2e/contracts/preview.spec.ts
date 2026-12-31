import { agencyUrl } from "../support/environment";
import { expect, test } from "../support/fixtures";
import { expectFits, fill, signIn, unique } from "../support/portal";
import { journeysIn, LANGUAGES } from "./support";

for (const language of LANGUAGES) {
  const { name, subdomain, m } = language;
  const { button, director, draft, expectStep, field, part } = journeysIn(language);

  test.describe(`The contract preview in ${name}`, () => {
    test("each part of it leads to the question where it is written", async ({ page }) => {
      const title = unique("Preview");
      await signIn(page, subdomain, director);
      const { id } = await draft(page, title);
      await page.goto(agencyUrl(subdomain, `/documents/contracts/${id}/edit?step=send`));
      await expectStep(page, "send");

      const preview = page.getByRole("dialog", { name: m.form.preview });
      const press = async (place: string) => {
        await button(page, m.form.preview).click();
        await expect(preview).toBeVisible();
        const label = fill(m.form.editPart, { name: `\u2068${place}\u2069` });
        await preview.getByRole("button", { name: label, exact: true }).first().click();
        await expect(preview).toBeHidden();
      };

      await button(page, m.form.preview).click();
      await expectFits(page);
      await page.keyboard.press("Escape");
      await expect(button(page, m.form.preview)).toBeFocused();

      await press(m.paper.fields.price);
      await expectStep(page, "money");
      await expect(part(page, "price")).toBeFocused();

      // A part of the question already on show only moves the focus.
      await press(m.paper.fields.schedule);
      await expectStep(page, "money");
      await expect(part(page, "schedule")).toBeFocused();

      await press(m.paper.secondParty);
      await expectStep(page, "client");
      const theirs = page.getByRole("group", { name: m.form.parties.secondParty });
      const theirName = theirs.getByRole("textbox", { name: m.paper.party.name });
      await expect(theirName).toBeFocused();
      await expect(theirName).toBeInViewport({ ratio: 1 });

      // Further down than the page shows at first, so the page has to follow.
      await press(m.paper.fields.obligationFirst);
      await expectStep(page, "work");
      await expect(part(page, "obligationFirst")).toBeFocused();
      await expect(part(page, "obligationFirst")).toBeInViewport({ ratio: 1 });

      await press(m.title);
      await expectStep(page, "name");
      await expect(field(page, m.title)).toBeFocused();
      await expectFits(page);
    });
  });
}
