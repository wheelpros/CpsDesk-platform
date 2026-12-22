import en from "../../src/locales/en/index";
import { agencyUrl } from "../support/environment";
import { expect, test } from "../support/fixtures";
import { expectFits, isPhone, signIn } from "../support/forms";
import { emailOf, LANGUAGES } from "./support";

const [english] = LANGUAGES;
const m = en.messages;

test.describe("who has Messages", () => {
  test("a teammate can contact the agency and see Notifications but not Settings", async ({
    page,
  }, info) => {
    await signIn(page, "acme", "teammate@acme.test");

    await page.goto(agencyUrl("acme", "/messages"));
    await expect(page.getByRole("heading", { name: m.contacts.agency })).toBeVisible();
    await expectFits(page);

    if (isPhone(info)) await page.getByRole("button", { name: en.shell.openMenu }).click();
    await expect(page.getByRole("link", { name: en.nav.notifications })).toBeVisible();
    await expect(page.getByRole("link", { name: en.nav.settings })).toHaveCount(0);
  });

  test("an Admin chats with colleagues, never with clients", async ({ page }) => {
    await signIn(page, "acme", emailOf("admin", english));
    await page.goto(agencyUrl("acme", "/messages"));
    await page.getByRole("button", { name: m.newChat }).click();
    await expect(page.getByRole("option", { name: new RegExp(english.manager) })).toBeVisible();
    await expectFits(page);
    await page.getByPlaceholder(m.searchPeople).fill(english.client);
    await expect(page.getByRole("option")).toHaveCount(0);
  });

  test("a client's profile has no Messages panel for staff who don't answer them", async ({
    page,
  }) => {
    await signIn(page, "acme", emailOf("super-admin", english));
    await page.goto(agencyUrl("acme", "/clients"));
    const answered = page.waitForResponse((res) =>
      /\/api\/messages\/clients\/[^/]+\/chat\?memberId=/.test(res.url()),
    );
    await page
      .getByRole("link", { name: en.clients.viewClient.replace("{{name}}", english.client) })
      .click();
    expect((await answered).status()).toBe(404);
    await expect(page.getByRole("region", { name: en.clientProfile.team.title })).toBeVisible();
    await expect(page.getByRole("region", { name: m.profile.title })).toHaveCount(0);
  });
});
