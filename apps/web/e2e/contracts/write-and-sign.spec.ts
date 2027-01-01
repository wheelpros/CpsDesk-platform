import { latestEmailTo } from "../support/environment";
import { expect, test } from "../support/fixtures";
import { expectFits, isPhone, signIn, unique } from "../support/portal";
import { journeysIn, LANGUAGES } from "./support";

for (const language of LANGUAGES) {
  const { name, subdomain, m, shared, documents } = language;
  const {
    button,
    card,
    client,
    director,
    expectStep,
    field,
    find,
    openContracts,
    part,
    pickClient,
    pickToday,
    sign,
  } = journeysIn(language);

  test.describe(`Contracts in ${name}`, () => {
    test("a contract is written step by step, sent, and signed by the client", async ({
      page,
    }, info) => {
      // Two people and eight steps, each checked for accessibility along the way.
      test.slow();
      const title = unique("Website");
      const next = () => button(page, shared.steps.next).click();

      await signIn(page, subdomain, director);
      await openContracts(page);
      await expectFits(page);
      await page.getByRole("link", { name: m.new }).first().click();

      await expectStep(page, "client");
      await pickClient(page);
      const theirs = page.getByRole("group", { name: m.form.parties.secondParty });
      const registration = theirs.getByLabel(m.paper.party.registration);
      // The client's last contract fills this in, so only a new number is a change.
      const number = unique("CR");
      await registration.fill(number);
      await expectFits(page);

      // There is no draft before the second step, so closing asks first.
      await page.getByRole("link", { name: shared.close, exact: true }).click();
      const question = page.getByRole("alertdialog", { name: shared.leaveForm.title });
      await expectFits(page);
      await question.getByRole("button", { name: shared.stay }).click();
      await expect(registration).toHaveValue(number);
      await next();

      // Moving on empty says what is missing, and offers to skip it.
      await expectStep(page, "name");
      await next();
      await expect(field(page, m.title)).toBeFocused();
      await expect(button(page, m.form.skip)).toBeVisible();
      await field(page, m.title).fill(title);
      await expectFits(page);
      await next();

      await expectStep(page, "work");
      await part(page, "purpose").fill("A new website for the shop");
      await part(page, "scopeIncluded").fill("Design\nBuild");
      await part(page, "obligationFirst").fill("Deliver on time");
      await expectFits(page);
      await next();

      await expectStep(page, "money");
      await part(page, "price").fill("SAR 48,000");
      await part(page, "schedule").fill("Half now, half on delivery");
      await next();

      await expectStep(page, "dates");
      await pickToday(page, m.startsOn);
      const lengths = page.getByRole("group", { name: m.form.lengthLabel });
      await lengths.getByRole("button", { name: /^6 / }).click();
      await part(page, "milestones").fill("Design in March, launch in June");
      await expectFits(page);
      await next();

      await expectStep(page, "revisions");
      await button(page, "2").click();
      await expect(part(page, "revisionCount")).not.toHaveValue("");
      await next();

      // Nothing but a plus, until a section is added from its pop-up.
      await expectStep(page, "more");
      await expect(page.getByRole("textbox")).toHaveCount(0);
      await button(page, m.form.more.add).click();
      const sections = page.getByRole("dialog", { name: m.form.more.add });
      await sections
        .getByRole("button", { name: new RegExp(`^${m.paper.sections.confidentiality}`) })
        .click();
      await expectFits(page);
      await button(page, m.form.more.done).click();
      await part(page, "confidentialInfo").fill("Everything not yet public");
      await expectFits(page);
      await next();

      await expectStep(page, "send");
      await expect(page.getByText(m.form.send.allSet)).toBeVisible();
      const position = field(page, m.sign.jobTitle);
      await position.fill("");
      await button(page, m.form.send.submit).click();
      await expect(position).toBeFocused();
      await expect(page.getByText(m.form.writeThis)).toBeVisible();
      await expectFits(page);
      await position.fill("Director");
      await expectFits(page);
      const before = new Date();
      await button(page, m.form.send.submit).click();
      await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
      await expect(page.getByText(m.status.waiting).first()).toBeVisible();
      await expectFits(page);
      const mail = await latestEmailTo(page.request, client, before);
      expect(mail.text).toContain("/documents/contracts/");

      // The client reads it, then signs it at the end of the page.
      await signIn(page, subdomain, client);
      await openContracts(page);
      await expectFits(page);
      const waiting = page.getByRole("list", { name: m.toSign.label });
      await waiting
        .getByRole("listitem")
        .filter({ hasText: title })
        .getByRole("link", { name: m.toSign.action })
        .click();
      await expect(page.getByText("A new website for the shop")).toBeVisible();
      await expect(page.getByText("Everything not yet public")).toBeVisible();
      await button(page, m.page.goToSignature).click();
      await expect(page.getByRole("heading", { name: m.sign.title })).toBeInViewport();
      await button(page, m.sign.submit).click();
      await expect(page.getByText(m.sign.agreeFirst)).toBeVisible();
      await expectFits(page);
      await sign(page, "Nora Client");
      await expect(page.getByText(m.toast.signed)).toBeVisible();
      await expect(page.getByRole("heading", { name: m.sign.title })).toBeHidden();
      await expect(page.getByText("Nora Client").first()).toBeVisible();
      await expect(page.getByText(/\d{2}:\d{2}/).first()).toBeVisible();

      await signIn(page, subdomain, director);
      await openContracts(page);
      await find(page, title);
      await expect(card(page, title)).toContainText(m.status.signed);
      await card(page, title).getByRole("link", { name: title }).click();
      await page.getByRole("tab", { name: m.page.history }).click();
      await expect(page.getByText(m.history.signed).first()).toBeVisible();
      await expect(button(page, m.menu.renew)).toBeVisible();
      await expectFits(page);
      if (!isPhone(info)) return;
      await page.goBack();
      await expect(page.getByRole("tab", { name: documents.tabs.contracts })).toBeVisible();
    });
  });
}
