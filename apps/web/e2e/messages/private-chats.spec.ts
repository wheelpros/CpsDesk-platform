import type { ChatContact } from "@cpsdesk/contracts";
import { agencyUrl } from "../support/environment";
import { test, expect, type Page } from "../support/fixtures";
import { expectFits, signIn, unique } from "../support/forms";
import { inThread, LANGUAGES, openChatRow, participantPage, sendMessage } from "./support";

const url = agencyUrl("acme", "/messages");
const [acme] = LANGUAGES;

async function openInbox(page: Page, role: string, locale: string) {
  await page.addInitScript((lang) => localStorage.setItem("cpsdesk.locale", lang), locale);
  await signIn(page, "acme", role + "@acme.test");
  await page.goto(url);
  await expect(page.locator("html")).toHaveAttribute("lang", locale);
}

for (const { m, name } of LANGUAGES) {
  const locale = name === "Arabic" ? "ar" : "en";
  test.describe("Private conversations in " + name, () => {
    test("owner and teammate use different chats with one manager", async ({ page, browser }) => {
      test.slow();
      const ownerText = unique("Owner");
      const teammateText = unique("Teammate");
      const teammate = await participantPage(browser, page);
      const manager = await participantPage(browser, page);
      try {
        await openInbox(page, "client", locale);
        await openChatRow(page, acme.manager);
        await sendMessage(page, m, ownerText);
        await expectFits(page);
        const privateUrl = page.url();
        await openInbox(teammate, "teammate", locale);
        await openChatRow(teammate, acme.manager);
        await sendMessage(teammate, m, teammateText);
        await expect(teammate).not.toHaveURL(privateUrl);
        await expect(inThread(teammate, m, ownerText)).toHaveCount(0);
        await expect(inThread(page, m, teammateText)).toHaveCount(0);
        await expectFits(teammate);
        await teammate.goto(privateUrl);
        await expect(teammate.getByRole("heading", { name: m.errors.unavailable })).toBeVisible();
        await expect(teammate.getByText(ownerText)).toHaveCount(0);
        await expectFits(teammate);
        await teammate.getByRole("button", { name: m.back }).click();
        await expect(teammate.getByRole("heading", { name: m.contacts.agency })).toBeVisible();
        await openInbox(manager, "account-manager", locale);
        const list = manager.getByRole("navigation", { name: m.chats, exact: true });
        await expect(list.getByRole("button", { name: /Northwind Owner/ })).toContainText(
          m.roles.owner,
        );
        await expect(list.getByRole("button", { name: /Nora Teammate/ })).toContainText(
          m.roles.teammate,
        );
        await expectFits(manager);
        await openChatRow(manager, "Nora Teammate");
        await expect(inThread(manager, m, teammateText)).toBeVisible();
        await expect(inThread(manager, m, ownerText)).toHaveCount(0);
        await expectFits(manager);
      } finally {
        await teammate.context().close();
        await manager.context().close();
      }
    });

    test("New chat distinguishes namesakes by company and title", async ({ page }) => {
      test.slow();
      // Keep the two real company and member IDs, giving the owners matching display names.
      await page.route("**/api/messages/contacts", async (route) => {
        const response = await route.fetch();
        const { items } = (await response.json()) as { items: ChatContact[] };
        for (const person of items.filter((c) => c.clientRole === "owner")) {
          person.name = "Sam Grey";
          person.jobTitle = person.company?.name === acme.client ? "Designer" : "Editor";
        }
        await route.fulfill({ response, json: { items } });
      });
      await openInbox(page, "director", locale);
      await page.getByRole("button", { name: m.newChat, exact: true }).click();
      await page.getByPlaceholder(m.searchPeople).fill("Sam Grey");
      const rows = page.getByRole("option", { name: /Sam Grey/ });
      await expect(rows).toHaveCount(2);
      await expect(rows.filter({ hasText: "Blue Dune Cafe" })).toContainText("Editor");
      await expect(rows.filter({ hasText: acme.client })).toContainText("Designer");
      await expectFits(page);
      await rows.filter({ hasText: acme.client }).click();
      await expect(page.getByRole("heading", { name: acme.owner })).toBeVisible();
    });
  });
}
