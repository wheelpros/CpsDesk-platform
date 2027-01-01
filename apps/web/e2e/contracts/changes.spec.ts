import { agencyUrl } from "../support/environment";
import { expect, test } from "../support/fixtures";
import { expectFits, signIn, unique } from "../support/portal";
import { journeysIn, LANGUAGES } from "./support";

for (const language of LANGUAGES) {
  const { name, subdomain, m, shared } = language;
  const { button, client, director, expectStep, field, openContract, part, sent, sign } =
    journeysIn(language);

  test.describe(`Changing a sent contract in ${name}`, () => {
    test("the client asks for a change, and signs once it is made", async ({ page }) => {
      const title = unique("Changes");
      await signIn(page, subdomain, director);
      const contract = await sent(page, title);

      await signIn(page, subdomain, client);
      await openContract(page, contract);
      await button(page, m.askChanges.open).click();
      await field(page, m.askChanges.label).fill("Please pay in three parts");
      await expectFits(page);
      await button(page, m.askChanges.submit).click();
      await expect(page.getByText(m.page.youAskedChanges)).toBeVisible();
      await expectFits(page);

      await signIn(page, subdomain, director);
      await openContract(page, contract);
      await expect(page.getByText("Please pay in three parts").first()).toBeVisible();
      await page.getByRole("link", { name: m.menu.edit }).first().click();
      await expect(page.getByRole("combobox", { name: m.client.label })).toBeDisabled();
      await page.goto(agencyUrl(subdomain, `/documents/contracts/${contract.id}/edit?step=money`));
      await expectStep(page, "money");
      await part(page, "schedule").fill("Three equal parts");
      await expect(page.getByRole("status").filter({ hasText: shared.saves.saved })).toHaveCount(1);
      await page.goto(agencyUrl(subdomain, `/documents/contracts/${contract.id}/edit?step=send`));
      await field(page, m.sign.jobTitle).fill("Director");
      await button(page, m.form.send.submit).click();
      await expect(page.getByText(m.status.waiting).first()).toBeVisible();

      await signIn(page, subdomain, client);
      await openContract(page, contract);
      await expect(page.getByText("Three equal parts")).toBeVisible();
      await sign(page, "Nora Client");
      await expect(page.getByText(m.toast.signed)).toBeVisible();
    });

    test("a contract taken back is gone for the client until it is sent again", async ({
      page,
    }) => {
      await signIn(page, subdomain, director);
      const contract = await sent(page, unique("Take back"));
      await openContract(page, contract);
      await button(page, m.takeBack.action).click();
      const question = page.getByRole("alertdialog", { name: m.takeBack.title });
      await expectFits(page);
      await question.getByRole("button", { name: m.takeBack.action }).click();
      await expect(page.getByText(m.toast.takenBack)).toBeVisible();
      await expect(page.getByText(m.status.draft).first()).toBeVisible();

      await signIn(page, subdomain, client);
      await page.goto(agencyUrl(subdomain, `/documents/contracts/${contract.id}`));
      await expect(page.getByText(m.page.gone)).toBeVisible();
      await expectFits(page);
    });
  });
}
