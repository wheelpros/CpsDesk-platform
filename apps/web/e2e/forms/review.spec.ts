import { expect, test } from "../support/fixtures";
import { agencyUrl } from "../support/environment";
import {
  journeysIn,
  LANGUAGES,
  expectFits,
  signIn,
  unique,
  question,
  sendForm,
  putAdminsOnTeams,
} from "../support/forms";
import { expectNoViolations } from "../support/accessibility";

for (const language of LANGUAGES) {
  const { name, subdomain, m } = language;
  const { manager, admin, button } = journeysIn(language);

  test.describe(`Forms in ${name}: review`, () => {
    test("a form goes through review: returned, changed, approved", async ({ page }) => {
      const title = unique("Clinic consent");
      await signIn(page, subdomain, `director@${subdomain}.test`);
      await putAdminsOnTeams(page);
      await signIn(page, subdomain, admin);
      const form = await sendForm(page, title, [
        { title: null, questions: [question("Who signs?")] },
      ]);

      await signIn(page, subdomain, manager);
      await page.goto(agencyUrl(subdomain, `/forms?open=${form.id}`));
      const reader = page.getByRole("dialog");
      await expect(reader).toContainText("Who signs?");
      await expectFits(page);
      await reader.getByRole("button", { name: m.action.return, exact: true }).click();
      await button(page, m.return.submit).click();
      await expect(page.getByText(m.return.missing)).toBeVisible();
      await page.getByLabel(m.return.note).fill("Ask for the date too.");
      await expectNoViolations(page);
      await button(page, m.return.submit).click();
      await expect(page.getByText(m.toast.returned)).toBeVisible();

      await signIn(page, subdomain, admin);
      await page.goto(agencyUrl(subdomain, `/forms?open=${form.id}`));
      await expect(reader).toContainText("Ask for the date too.");
      await reader.getByRole("button", { name: m.action.edit, exact: true }).click();
      await expect(page.getByText("Ask for the date too.")).toBeVisible();
      await button(page, m.builder.continue).click();
      await button(page, m.builder.continue).click();
      await button(page, m.builder.sendForReview).click();
      await expect(page.getByText(m.toast.sentForReview)).toBeVisible();

      await signIn(page, subdomain, manager);
      await page.goto(agencyUrl(subdomain, `/forms?open=${form.id}`));
      await reader.getByRole("button", { name: m.action.approve }).click();
      await expect(page.getByText(m.toast.approved)).toBeVisible();
    });
  });
}
