import type { ChatContact } from "@cpsdesk/contracts";
import { agencyUrl } from "../support/environment";
import { test, expect } from "../support/fixtures";
import { expectFits, signIn, unique } from "../support/forms";
import { inThread, LANGUAGES, openChatRow, secondPerson, sendMessage } from "./support";

for (const language of LANGUAGES) {
  const { name, subdomain, m, manager, owner } = language;
  test("an earlier manager stays read-only in " + name, async ({ page, browser }) => {
    test.slow();
    await signIn(page, subdomain, "client@" + subdomain + ".test");
    const url = agencyUrl(subdomain, "/messages");
    await page.goto(url);
    await openChatRow(page, manager);
    const text = unique("Earlier");
    const sent = page.waitForResponse(
      (r) => r.url().endsWith("/messages") && r.request().method() === "POST",
    );
    await sendMessage(page, m, text);
    expect((await sent).status()).toBe(201);
    const director = await secondPerson(browser, language, "director", page);
    try {
      const path = await director.evaluate(
        async ({ manager, owner }) => {
          const { items } = (await (await fetch("/api/messages/contacts")).json()) as {
            items: ChatContact[];
          };
          const clientId = items.find((c) => c.name === owner)!.clientId;
          const staffId = items.find((c) => c.name === manager)!.userId;
          return { path: "/api/clients/" + clientId + "/staff", staffId };
        },
        { manager, owner },
      );
      try {
        const removed = await director.evaluate(
          async ({ path, staffId }) => (await fetch(path + "/" + staffId, { method: "DELETE" })).ok,
          path,
        );
        expect(removed).toBe(true);
        await page.goto(url);
        await expect(page.getByRole("heading", { name: m.contacts.earlier })).toBeVisible();
        await openChatRow(page, manager);
        await expect(inThread(page, m, text)).toBeVisible();
        await expect(page.getByRole("textbox", { name: m.typeMessage })).toHaveCount(0);
        await expectFits(page);
      } finally {
        const restored = await director.evaluate(
          async ({ path, staffId }) =>
            (
              await fetch(path, {
                method: "POST",
                headers: { "content-type": "application/json" },
                body: JSON.stringify({ userId: staffId }),
              })
            ).ok,
          path,
        );
        expect(restored).toBe(true);
      }
    } finally {
      await director.context().close();
    }
  });
}
