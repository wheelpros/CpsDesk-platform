import { agencyUrl } from "../support/environment";
import { expect, test } from "../support/fixtures";
import { expectFits, signIn, unique } from "../support/forms";
import {
  emailOf,
  inThread,
  LANGUAGES,
  openChatRow,
  openChatWith,
  secondPerson,
  sendMessage,
} from "./support";

for (const language of LANGUAGES) {
  const { name, subdomain, m, manager, director, client } = language;

  test.describe(`Messages in ${name}`, () => {
    test("the account manager and the client's owner chat live", async ({ page, browser }) => {
      // Two people sign in, each in their own browser.
      test.slow();
      const hello = unique("Hello");
      const reply = unique("Thanks");
      await signIn(page, subdomain, emailOf("account-manager", language));
      await page.goto(agencyUrl(subdomain, "/messages"));
      await expect(page.getByRole("heading", { level: 1, name: m.title })).toBeVisible();
      await expectFits(page);
      await openChatWith(page, m, language.owner);
      await sendMessage(page, m, hello);
      await expectFits(page);

      const owner = await secondPerson(browser, language, "client", page);
      await owner.goto(agencyUrl(subdomain, "/messages"));
      await openChatRow(owner, manager);
      await expect(inThread(owner, m, hello)).toBeVisible();
      await expectFits(owner);
      await sendMessage(owner, m, reply);

      await expect(inThread(page, m, reply)).toBeVisible();
      await owner.context().close();
    });

    test("the Director keeps a chat of their own with the client", async ({ page, browser }) => {
      test.slow();
      const note = unique("From the Director");
      await signIn(page, subdomain, emailOf("director", language));
      await page.goto(agencyUrl(subdomain, "/messages"));
      await openChatWith(page, m, language.owner);
      await sendMessage(page, m, note);

      const owner = await secondPerson(browser, language, "client", page);
      await owner.goto(agencyUrl(subdomain, "/messages"));
      await openChatRow(owner, director);
      await expect(inThread(owner, m, note)).toBeVisible();
      await owner.goto(agencyUrl(subdomain, "/messages"));
      await openChatRow(owner, manager);
      await expect(owner.getByRole("textbox", { name: m.typeMessage })).toBeVisible();
      await expect(inThread(owner, m, note)).toHaveCount(0);
      await owner.context().close();
    });

    test("the client's profile shows the account manager's chat with them", async ({ page }) => {
      // The whole profile loads and is checked with axe, beside the chat.
      test.slow();
      const latest = unique("Latest");
      await signIn(page, subdomain, emailOf("account-manager", language));
      await page.goto(agencyUrl(subdomain, "/messages"));
      await openChatWith(page, m, language.owner);
      await sendMessage(page, m, latest);

      await page.goto(agencyUrl(subdomain, "/clients"));
      await page
        .getByRole("link", { name: language.viewClient.replace("{{name}}", client) })
        .click();
      const panel = page.getByRole("region", { name: m.profile.title });
      await expect(panel.getByText(latest)).toBeVisible();
      await expectFits(page);
      await panel
        .getByRole("region", { name: new RegExp(language.owner) })
        .getByRole("button", { name: m.profile.open })
        .click();
      await expect(page).toHaveURL(/\/messages\?chat=/);
      await expect(inThread(page, m, latest)).toBeVisible();
    });
  });
}
