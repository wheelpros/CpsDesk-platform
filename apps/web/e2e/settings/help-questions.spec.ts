import ar from "../../src/locales/ar/index";
import en from "../../src/locales/en/index";
import { isolate } from "../../src/shared/lib/bidi";
import { agencyUrl, sessionFile } from "../support/environment";
import { expect, test, type Page } from "../support/fixtures";
import { expectFits, fill, signIn, unique } from "../support/portal";
import { copy } from "./settings-copy";
import { api, openSection } from "./settings-pages";

const english = en;
const arabic = ar as unknown as typeof en;

async function readAsClient(page: Page, subdomain: string, m: typeof en) {
  await signIn(page, subdomain, `client@${subdomain}.test`);
  await page.goto(agencyUrl(subdomain, "/help"));
  await expect(page.getByRole("region", { name: m.helpCenter.contact.title })).toBeVisible();
}

for (const { lang, m } of [
  { lang: "en", m: english },
  { lang: "ar", m: arabic },
] as const) {
  const { subdomain } = copy[lang];
  const write = m.helpCenter.write;

  test.describe(`the Help Center in Settings, ${lang}`, () => {
    test.use({ locale: lang, storageState: sessionFile(subdomain) });

    test("a question is written, read by clients, hidden and removed", async ({
      page,
      browser,
    }) => {
      test.setTimeout(90_000);
      const question = unique("Where are my files?");
      await openSection(page, copy[lang], m.settings.sections.helpCenter.title);
      await page.getByRole("button", { name: write.add }).click();
      const dialog = page.getByRole("dialog", { name: write.addTitle });
      await expectFits(page);

      await dialog.getByRole("button", { name: write.add }).click();
      await expect(dialog.getByText(write.questionRequired)).toBeVisible();
      await expect(dialog.getByText(write.answerRequired)).toBeVisible();
      await dialog.getByLabel(write.question, { exact: true }).fill(question);
      await dialog.getByRole("textbox", { name: write.answer }).click();
      await page.keyboard.type("Open Files.");
      await page.keyboard.press("Enter");
      await page.keyboard.type("Then choose one.");
      await dialog.getByRole("button", { name: write.add }).click();
      await expect(page.getByText(write.added)).toBeVisible();
      const row = page.getByRole("listitem").filter({ hasText: question });
      await expect(row).toBeVisible();
      await expectFits(page);

      const visitor = await browser.newContext({ locale: lang });
      const client = await visitor.newPage();
      await readAsClient(client, subdomain, m);
      const answer = client.getByText("Then choose one.", { exact: true });
      await expect(answer).toHaveCount(0);
      await client.getByRole("button", { name: question }).click();
      await expect(answer).toBeVisible();
      // On a line of its own, in its own direction, from the side the page is read from.
      expect(
        await answer.evaluate((line) => {
          const { unicodeBidi, textAlign } = getComputedStyle(line);
          return { unicodeBidi, textAlign };
        }),
      ).toEqual({ unicodeBidi: "plaintext", textAlign: lang === "ar" ? "right" : "left" });
      await expectFits(client);

      await row.getByRole("button", { name: write.edit }).click();
      await page.getByRole("switch", { name: write.show }).click();
      await page.getByRole("button", { name: write.save }).click();
      await expect(row.getByText(write.hidden)).toBeVisible();
      await client.reload();
      await expect(client.getByRole("region", { name: m.helpCenter.contact.title })).toBeVisible();
      await expect(client.getByRole("button", { name: question })).toHaveCount(0);
      await visitor.close();

      await row
        .getByRole("button", { name: fill(write.remove, { question: isolate(question) }) })
        .click();
      await page
        .getByRole("alertdialog")
        .getByRole("button", { name: write.removeConfirm })
        .click();
      await expect(page.getByText(write.removed)).toBeVisible();
      await expect(row).toHaveCount(0);
    });
  });
}

test.describe("someone the Director gives only the Help Center", () => {
  test.use({ locale: "ar", storageState: sessionFile("beta") });

  test("finds it in Settings, and nothing else there", async ({ page, browser }) => {
    await page.goto(agencyUrl("beta", "/settings"));
    const people = await api<{ id: string; role: string }[]>(
      page,
      "GET",
      "/settings/permissions/people",
    );
    const admin = people.find(({ role }) => role === "admin")!;
    // Left in place: the desktop and phone runs share this person.
    await api(page, "PUT", `/settings/permissions/people/${admin.id}`, {
      changes: [{ permission: "help.manage", allowed: true }],
    });

    const context = await browser.newContext({ locale: "ar" });
    const writer = await context.newPage();
    await signIn(writer, "beta", "admin@beta.test");
    await writer.goto(agencyUrl("beta", "/settings"));
    const main = writer.getByRole("main");
    await expect(main.getByRole("link")).toHaveCount(1);
    await main.getByRole("link").click();
    await expect(writer.getByRole("button", { name: arabic.helpCenter.write.add })).toBeVisible();
    await writer.goto(agencyUrl("beta", "/settings/company"));
    await expect(writer).not.toHaveURL(/company/);
    await context.close();
  });
});
