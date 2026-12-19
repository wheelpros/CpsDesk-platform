import { agencyUrl, sessionFile } from "../support/environment";
import { expect, test } from "../support/fixtures";
import { openClaudeAreas } from "./area-picker";
import { mockConnectedApps } from "./connected-apps-mock";

for (const locale of ["en", "ar"] as const) {
  const english = locale === "en";
  const host = english ? "acme" : "beta";
  test.describe("Shared changes " + locale, () => {
    test.use({ locale, storageState: sessionFile(host) });
    test("the Director can enable sending independently of marking a chat read", async ({
      page,
    }) => {
      const sent = await mockConnectedApps(page, {
        available: ["messages:write", "chat_sending:write"],
      });
      await page.goto(agencyUrl(host, "/settings/connected-apps"));
      const areas = await openClaudeAreas(page, locale);
      const send = areas.getByRole("checkbox", {
        name: english
          ? "Send staff and client chat messages"
          : "إرسال رسائل في محادثات الموظفين والعملاء",
        exact: true,
      });
      const mark = areas.getByRole("checkbox", {
        name: english
          ? "Mark your staff and client chats as read"
          : "تعليم محادثاتك مع الموظفين والعملاء كمقروءة",
        exact: true,
      });
      await areas
        .getByRole("button", { name: english ? /^Messages and meetings/ : /^الرسائل والاجتماعات/ })
        .click();
      await expect(send).not.toBeChecked();
      await send.press("Space");
      await expect(send).toBeChecked();
      await expect(mark).not.toBeChecked();
      await areas.getByRole("button", { name: english ? "Done" : "تم", exact: true }).click();
      await page.getByRole("button", { name: english ? "Save" : "حفظ", exact: true }).click();
      await expect(page.getByText(english ? "Settings saved" : "تم حفظ الإعدادات")).toBeVisible();
      expect(sent).toHaveLength(1);
      expect(sent[0]?.body).toMatchObject({
        applications: expect.arrayContaining([
          { id: "cpsdesk-claude", access: ["chat_sending:write"] },
          { id: "cpsdesk-chatgpt", access: [] },
        ]),
      });
    });
  });
}
