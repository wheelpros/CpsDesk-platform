import { agencyUrl } from "../support/environment";
import { expect, test } from "../support/fixtures";
import { expectFits, signIn, unique } from "../support/portal";
import { journeysIn, LANGUAGES } from "./support";

for (const language of LANGUAGES) {
  const { name, subdomain, m, shared } = language;
  const { button, director, draft, expectStep, part } = journeysIn(language);

  test.describe(`What a contract still misses in ${name}`, () => {
    test("the last question leads to each one left, then back to send it", async ({ page }) => {
      await signIn(page, subdomain, director);
      const missing = ["scopeIncluded", "price", "schedule"] as const;
      const { id } = await draft(page, unique("Unfinished"), missing);
      await page.goto(agencyUrl(subdomain, `/documents/contracts/${id}/edit?step=send`));
      await expectStep(page, "send");

      // One row for each question, with the answers it misses.
      const rows = page.locator('ul[aria-labelledby="contract-left"]').getByRole("button");
      await expect(rows).toHaveCount(2);
      await expect(rows.first()).toContainText(m.form.steps.work.question);
      await expect(rows.first()).toContainText(m.paper.fields.scopeIncluded);
      await expect(rows.last()).toContainText(m.paper.fields.price);
      await expect(rows.last()).toContainText(m.paper.fields.schedule);
      await expect(button(page, m.form.send.submit)).toHaveCount(0);
      await expectFits(page);

      // From here Next only stops where something is missing.
      await button(page, m.form.send.finish).click();
      await expectStep(page, "work");
      await expect(part(page, "scopeIncluded")).toBeFocused();
      await part(page, "scopeIncluded").fill("Design");
      await button(page, shared.steps.next).click();
      await expectStep(page, "money");
      await part(page, "price").fill("SAR 48,000");
      await button(page, shared.steps.next).click();
      await expect(part(page, "schedule")).toBeFocused();
      await button(page, m.form.skip).click();

      await expectStep(page, "send");
      await expect(rows).toHaveCount(1);
      await rows.click();
      await expectStep(page, "money");
      await expect(part(page, "schedule")).toBeFocused();
      await part(page, "schedule").fill("Half now, half on delivery");
      await button(page, shared.steps.next).click();

      await expectStep(page, "send");
      await expect(page.getByText(m.form.send.allSet)).toBeVisible();
      await expect(button(page, m.form.send.submit)).toBeEnabled();
      await expectFits(page);
    });
  });
}
