import ar from "../src/locales/ar/index";
import en from "../src/locales/en/index";
import { expectNoViolations } from "./support/accessibility";
import { chooseAction, chooseFromMore } from "./support/actions";
import { agencyUrl, directorOf } from "./support/environment";
import { expectFits, isPhone, signIn, unique } from "./support/forms";
import { expect, test, type Page } from "./support/fixtures";

type Copy = typeof en;

const LANGUAGES = [
  { name: "English", subdomain: "acme", m: en },
  { name: "Arabic", subdomain: "beta", m: ar as unknown as Copy },
] as const;

for (const { name, subdomain, m } of LANGUAGES) {
  const n = m.notifications;
  const c = m.announcements.compose;
  const clientOwner = `client@${subdomain}.test`;

  const actionsFor = (page: Page, title: string) =>
    page.getByRole("button", {
      name: m.announcements.sent.actionsFor.replace("{{title}}", title),
    });

  async function announce(page: Page, title: string) {
    await signIn(page, subdomain, directorOf(subdomain));
    await page.goto(agencyUrl(subdomain, "/notifications"));
    await page.getByRole("button", { name: m.announcements.new }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByRole("radio", { name: new RegExp(`^${c.clients}`) }).check();
    await dialog.getByRole("button", { name: c.next }).click();

    // Moving on without a title or a message says what is missing.
    await dialog.getByRole("button", { name: c.next }).click();
    await expect(dialog.getByText(c.errors.required).first()).toBeVisible();
    await dialog.getByLabel(c.title, { exact: true }).fill(title);
    await dialog.getByLabel(c.body, { exact: true }).fill("Our office is closed on the 25th.");
    await expectFits(page);
    await dialog.getByRole("button", { name: c.next }).click();
    await expect(dialog.getByText(title)).toBeVisible();
    await dialog.getByRole("button", { name: c.send }).click();
    await expect(dialog).toBeHidden();
  }

  test.describe(`Notifications in ${name}`, () => {
    test("a director's announcement reaches a client's owner, who opens and reads it", async ({
      page,
    }, info) => {
      test.slow();
      const title = unique("Office closed");
      await announce(page, title);

      await signIn(page, subdomain, clientOwner);
      if (!isPhone(info)) {
        const menuItem = page.getByRole("link", { name: new RegExp(m.nav.notifications) });
        await expect(menuItem).toContainText(/\d/);
      }
      await page.goto(agencyUrl(subdomain, "/notifications"));
      await expect(page.getByRole("heading", { level: 1, name: n.title })).toBeVisible();
      await expectFits(page);

      await page.getByRole("link", { name: new RegExp(title) }).click();
      const dialog = page.getByRole("dialog");
      await expect(dialog.getByRole("heading", { name: title })).toBeVisible();
      await expect(dialog.getByText("Our office is closed on the 25th.")).toBeVisible();
      await expectFits(page);
      await page.keyboard.press("Escape");
      await expect(page).not.toHaveURL(/announcement=/);

      // Opening it read it: it has left the Unread tab.
      await page.getByRole("tab", { name: new RegExp(n.tabs.unread) }).click();
      await expect(page.getByRole("link", { name: new RegExp(title) })).toHaveCount(0);
    });

    test("a sent announcement is corrected, then deleted from everyone's list", async ({
      page,
    }, info) => {
      test.slow();
      const s = m.announcements.sent;
      const title = unique("Closed early");
      const corrected = `${title} at noon`;
      await announce(page, title);
      await page.getByRole("tab", { name: n.tabs.sent }).click();
      await expectFits(page);

      await actionsFor(page, title).click();
      await chooseAction(page, info, s.edit.action);
      const editing = page.getByRole("dialog");
      await expect(editing.getByText(s.noRecall)).toBeVisible();
      await editing.getByLabel(c.title, { exact: true }).fill(corrected);
      await expectFits(page);
      await editing.getByRole("button", { name: s.edit.submit }).click();
      await expect(editing).toBeHidden();
      await expect(page.getByRole("link", { name: corrected })).toBeVisible();

      await actionsFor(page, corrected).click();
      await chooseAction(page, info, s.delete.action);
      const removing = page.getByRole("alertdialog");
      await expect(removing.getByText(s.noRecall)).toBeVisible();
      await removing.getByRole("textbox").fill("DELETE");
      await removing.getByRole("button", { name: s.delete.submit }).click();
      await expect(page.getByRole("link", { name: corrected })).toHaveCount(0);

      await signIn(page, subdomain, clientOwner);
      await page.goto(agencyUrl(subdomain, "/notifications"));
      await expect(page.getByRole("tab", { name: n.tabs.sent })).toHaveCount(0);
      await expect(page.getByRole("link", { name: new RegExp(title) })).toHaveCount(0);
    });

    test("whoever sent it changes who has it, from the announcement itself", async ({
      page,
    }, info) => {
      test.slow();
      const s = m.announcements.sent;
      const people = s.edit.people;
      const title = unique("New price list");
      await announce(page, title);
      await page.getByRole("tab", { name: n.tabs.sent }).click();
      await page.getByRole("link", { name: title }).click();
      const detail = page.getByRole("dialog");
      await expect(
        detail.getByRole("heading", { name: m.announcements.detail.sentTo }),
      ).toBeVisible();
      await expectNoViolations(page);
      await expectFits(page);

      await detail.getByRole("button", { name: s.edit.action, exact: true }).click();
      const editing = page.getByRole("dialog", { name: s.edit.title });
      await expect(editing.getByText(people.same)).toBeVisible();
      await editing.getByRole("radio", { name: c.chosen }).check();
      const chosen = editing.getByRole("button", { name: c.remove.replace("{{name}}", "") });
      while ((await chosen.count()) > 0) await chosen.first().click();
      await editing.getByRole("button", { name: s.edit.submit }).click();
      await expect(editing.getByText(c.errors.pickSomeone)).toBeVisible();
      await expectNoViolations(page);

      await editing.getByRole("radio", { name: c.everyone }).check();
      await editing.getByLabel(c.title, { exact: true }).fill(`${title} for 2027`);
      await editing.getByRole("button", { name: s.edit.submit }).click();
      await expect(editing).toBeHidden();
      await expect(detail.getByRole("heading", { name: `${title} for 2027` })).toBeVisible();

      const more = isPhone(info) ? m.shared.moreActions : m.shared.more;
      await chooseFromMore(detail, info, more, s.delete.action);
      const removing = page.getByRole("alertdialog");
      await removing.getByRole("textbox").fill("DELETE");
      await removing.getByRole("button", { name: s.delete.submit }).click();
      await expect(detail).toBeHidden();
      await expect(actionsFor(page, title)).toHaveCount(0);
    });

    test("preferences change how a category arrives, and are kept", async ({ page }) => {
      await signIn(page, subdomain, clientOwner);
      await page.goto(agencyUrl(subdomain, "/notifications"));
      const open = () => page.getByRole("button", { name: n.preferences.open }).click();
      const formsEmail = () =>
        page.getByRole("switch", {
          name: n.preferences.emailFor.replace("{{category}}", n.categories.forms),
        });

      await open();
      await expect(formsEmail()).toBeVisible();
      await expectFits(page);
      const before = await formsEmail().getAttribute("aria-checked");
      await formsEmail().click();
      await page.getByRole("button", { name: n.preferences.save }).click();
      await expect(page.getByText(n.preferences.saved)).toBeVisible();

      await open();
      await expect(formsEmail()).toHaveAttribute(
        "aria-checked",
        before === "true" ? "false" : "true",
      );
    });

    test("a client's teammate can open their Notifications inbox", async ({ page }, info) => {
      test.skip(subdomain !== "acme", "Only the English agency has a teammate");
      await signIn(page, subdomain, "teammate@acme.test");
      if (isPhone(info)) await page.getByRole("button", { name: m.shell.openMenu }).click();
      const inbox = page.waitForResponse(
        (res) => new URL(res.url()).pathname === "/api/notifications",
      );
      await page.getByRole("link", { name: m.nav.notifications }).click();
      expect((await inbox).status()).toBe(200);
      await expect(page.getByRole("heading", { level: 1, name: n.title })).toBeVisible();
      await expectFits(page);
    });
  });
}
