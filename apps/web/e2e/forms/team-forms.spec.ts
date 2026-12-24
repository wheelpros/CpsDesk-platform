import { expect, test } from "../support/fixtures";
import { directorOf, agencyUrl } from "../support/environment";
import { expectFits, journeysIn, isPhone, LANGUAGES, signIn, unique } from "../support/forms";
import en from "../../src/locales/en/index";
import ar from "../../src/locales/ar/index";

for (const language of LANGUAGES) {
  const { m, name, subdomain } = language;
  const copy = (subdomain === "acme" ? en : ar).teamForms;
  const { button, admin, openForms, openMenu } = journeysIn(language);
  test("Team forms in " + name + " · send, answer, review and close", async ({ page }, info) => {
    test.setTimeout(120_000);
    const title = unique("Weekly check-in");
    const confirm = async (label: string) => {
      await button(page, label).click();
      await page.getByRole("alertdialog").getByRole("button", { name: label, exact: true }).click();
    };
    await signIn(page, subdomain, directorOf(subdomain));
    await openForms(page);
    await page.getByRole("tab", { name: copy.title, exact: true }).click();
    await button(page, copy.new).click();
    await page.getByLabel(m.builder.name, { exact: true }).fill(title);
    await page.getByRole("switch", { name: copy.everyone }).press("Space");
    await page.getByRole("button").filter({ hasText: m.typeHint.text }).click();
    await page.getByLabel(m.builder.questionText).fill("What worked?");
    await button(page, m.builder.done).click();
    await expectFits(page);
    await confirm(copy.send);
    await expect(page.getByRole("heading", { name: title })).toBeVisible();
    const url = page.url();
    await expect(page.getByRole("link", { name: copy.export })).toBeVisible();
    await expectFits(page);
    await signIn(page, subdomain, admin);
    await page.goto(agencyUrl(subdomain, "/forms?team=true"));
    await page.getByRole("link").filter({ hasText: title }).click();
    await button(page, copy.submit).click();
    const answer = page.getByRole("textbox", { name: "What worked?" });
    await expect(answer).toBeFocused();
    await answer.fill("Launch checklist");
    await expectFits(page);
    await confirm(copy.submit);
    await expect(page.getByText("Launch checklist")).toBeVisible();
    await expect(button(page, copy.submit)).toHaveCount(0);
    await expect(page.getByRole("link", { name: copy.export })).toHaveCount(0);
    await signIn(page, subdomain, directorOf(subdomain));
    await page.goto(url);
    await page.locator("summary").filter({ hasText: copy.answered }).first().click();
    await expect(page.getByText("Launch checklist")).toBeVisible();
    await confirm(copy.close);
    await expect(button(page, copy.reopen)).toBeVisible();
    await confirm(copy.reopen);
    await expect(button(page, copy.close)).toBeVisible();
    if (isPhone(info)) {
      await button(page, m.action.delete).click();
    } else {
      await page.goto(agencyUrl(subdomain, "/forms?team=true"));
      await openMenu(page, title);
      await page.getByRole("menuitem", { name: m.action.delete, exact: true }).click();
    }
    const dialog = page.getByRole("alertdialog", { name: m.delete.title });
    await expect(dialog.getByRole("link", { name: m.delete.exportFirst })).toBeVisible();
    await dialog.getByRole("textbox").fill("DELETE");
    await dialog.getByRole("button", { name: m.delete.submit }).click();
    await expect(page.getByRole("heading", { name: copy.title })).toBeVisible();
    await expect(page.getByRole("link").filter({ hasText: title })).toHaveCount(0);
  });
}
