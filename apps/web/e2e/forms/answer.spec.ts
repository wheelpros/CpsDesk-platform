import { expect, test } from "../support/fixtures";
import { agencyUrl } from "../support/environment";
import {
  journeysIn,
  LANGUAGES,
  PNG,
  expectFits,
  signIn,
  isPhone,
  unique,
  fill,
  question,
  checklist,
  sendForm,
} from "../support/forms";

for (const language of LANGUAGES) {
  const { name, subdomain, m, shared } = language;
  const { manager, client, openForms, find, card, button, answer } = journeysIn(language);

  test.describe(`Forms in ${name}: answer`, () => {
    test("a client answers a form, stops half way, comes back and sends it", async ({
      page,
    }, info) => {
      const title = unique("Campaign brief");
      await signIn(page, subdomain, manager);
      const form = await sendForm(page, title, [
        {
          title: null,
          questions: [
            question("What is the product name?"),
            checklist("Where should it run?", ["Cairo", "Giza"]),
            question("Upload your logo", { type: "file" }),
            question("Anything else?", { type: "paragraph", required: false }),
          ],
        },
      ]);

      await signIn(page, subdomain, client);
      await openForms(page);
      await find(page, title);
      await expectFits(page);
      await card(page, title).click();
      await expect(page.getByRole("heading", { level: 2, name: title })).toBeVisible();
      await expectFits(page);
      await button(page, m.answer.start).click();
      await button(page, m.answer.next).click();
      await expect(page.getByText(m.answer.needed)).toBeVisible();
      await expectFits(page);
      const text = page.getByRole("textbox", { name: "What is the product name?" });
      await expect(text).toBeFocused();
      await text.fill("Oslo sofa");
      await text.press("Enter");
      await expect(page.getByRole("heading", { name: "Where should it run?" })).toBeVisible();
      await expect(page.getByText(m.save.saved, { exact: true })).toBeVisible();

      await page.getByRole("link", { name: m.answer.saveAndClose }).click();
      await find(page, title);
      await expect(card(page, title)).toContainText(
        fill(m.progress.answered, { done: 1, total: 4 }),
      );
      await card(page, title).click();
      await button(page, m.answer.continue).click();
      await expect(page.getByRole("heading", { name: "Where should it run?" })).toBeVisible();
      if (isPhone(info)) await page.getByRole("checkbox", { name: "Giza" }).check();
      else await page.keyboard.press("b");
      await expect(page.getByRole("checkbox", { name: "Giza" })).toBeChecked();
      await expectFits(page);
      await button(page, m.answer.next).click();

      const choose = async (buffer: Buffer) => {
        const [chooser] = await Promise.all([
          page.waitForEvent("filechooser"),
          page.getByRole("button", { name: m.answer.chooseFile }).click(),
        ]);
        await chooser.setFiles({
          name: "logo.png",
          mimeType: "image/png",
          buffer,
        });
      };
      await choose(Buffer.alloc(5 * 1024 * 1024 + 1));
      await expect(page.getByText(m.answer.fileTooBig)).toBeVisible();
      // Not a picture, whatever its name says: only the server can tell.
      await choose(Buffer.from("not a picture"));
      await expect(page.getByText("logo.png").first()).toBeVisible();
      await expectFits(page);
      await button(page, m.answer.next).click();
      await button(page, m.answer.skip).click();

      await expect(page.getByRole("heading", { name: m.review.title })).toBeVisible();
      await expectFits(page);
      await button(page, m.review.send).click();
      await expect(page.getByText(m.answer.fileType)).toBeVisible();
      await button(page, m.answer.removeFile).click();
      await choose(PNG);
      await button(page, m.answer.next).click();
      await button(page, m.answer.skip).click();
      await button(page, m.review.send).click();
      await expect(page.getByRole("heading", { name: m.sent.title })).toBeVisible();
      await expectFits(page);

      await signIn(page, subdomain, manager);
      await page.goto(agencyUrl(subdomain, `/forms?open=${form.id}`));
      const reader = page.getByRole("dialog");
      await expect(reader).toContainText("Oslo sofa");
      await expect(reader).toContainText("logo.png");
      await expectFits(page);
      const [download] = await Promise.all([
        page.waitForEvent("download"),
        reader.getByRole("link", { name: m.action.export }).click(),
      ]);
      expect(download.suggestedFilename()).toMatch(/\.xlsx$/);

      await page.goto(agencyUrl(subdomain, `/clients/${form.client.id}`));
      const responses = page.getByRole("region", { name: m.profile.responses });
      await responses.getByRole("button").filter({ hasText: title }).click();
      await expect(reader).toContainText("Oslo sofa");
      await reader.getByRole("button", { name: shared.close }).click();
      await expectFits(page);
    });

    test("a long form is answered a section at a time and not sent unfinished", async ({
      page,
    }, info) => {
      const title = unique("Discovery");
      await signIn(page, subdomain, manager);
      const form = await sendForm(page, title, [
        { title: "Your company", questions: [question("Legal name?"), question("Since when?")] },
        {
          title: "Your customers",
          questions: [checklist("How many?", ["Few", "Many"], { single: true, required: false })],
        },
      ]);
      await signIn(page, subdomain, client);
      await answer(page, form.id);
      await button(page, m.answer.start).click();
      await page.getByRole("textbox", { name: "Legal name?" }).fill("Nile Furniture");
      await page.getByRole("textbox", { name: "Legal name?" }).press("Enter");
      await expect(page.getByRole("textbox", { name: "Since when?" })).toBeFocused();
      await expectFits(page);
      await button(page, m.answer.nextSection).click();
      await page.getByRole("radio", { name: "Many" }).check();
      await button(page, m.answer.clearChoice).click();
      await expect(page.getByRole("radio", { name: "Many" })).not.toBeChecked();
      if (isPhone(info)) {
        await button(page, m.answer.allSections).click();
        await expectFits(page);
        await page.keyboard.press("Escape");
      }
      await button(page, m.answer.review).click();

      await expect(
        page.getByRole("heading", { name: fill(m.review.needed_one, { count: 1 }) }),
      ).toBeVisible();
      await expectFits(page);
      await button(page, m.review.send).click();
      await expect(page.getByText(m.answer.needed)).toBeVisible();
      await page.getByRole("textbox", { name: "Since when?" }).fill("2009");
      await button(page, m.answer.nextSection).click();
      await button(page, m.answer.review).click();
      await button(page, m.review.send).click();
      await expect(page.getByRole("heading", { name: m.sent.title })).toBeVisible();
      await page.reload();
      await expect(page.getByRole("heading", { level: 2, name: title })).toBeVisible();
      await expect(page.getByText("2009")).toBeVisible();
    });
  });
}
