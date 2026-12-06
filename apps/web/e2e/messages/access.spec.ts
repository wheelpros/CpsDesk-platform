import en from "../../src/locales/en.json" with { type: "json" };
import { agencyUrl } from "../support/environment";
import { expect, test } from "../support/fixtures";
import { expectFits, signIn } from "../support/forms";
import { emailOf, LANGUAGES } from "./support";

const [english] = LANGUAGES;
const m = en.messages;

test.describe("who has Messages", () => {
  test("a client's teammate has no Messages", async ({ page }) => {
    await signIn(page, "acme", "teammate@acme.test");
    await expect(page.getByRole("link", { name: en.nav.messages })).toHaveCount(0);
    await page.goto(agencyUrl("acme", "/messages"));
    await expect(page).not.toHaveURL(/\/messages/);
  });

  test("an Admin chats with colleagues, never with clients", async ({ page }) => {
    await signIn(page, "acme", emailOf("admin", english));
    await page.goto(agencyUrl("acme", "/messages"));
    await page.getByRole("combobox", { name: m.newChatLabel }).click();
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
      /\/api\/messages\/clients\/[^/]+\/chat$/.test(res.url()),
    );
    await page
      .getByRole("link", { name: en.clients.viewClient.replace("{{name}}", english.client) })
      .click();
    expect((await answered).status()).toBe(404);
    await expect(page.getByRole("region", { name: en.clientProfile.team.title })).toBeVisible();
    await expect(page.getByRole("region", { name: m.profile.title })).toHaveCount(0);
  });
});
