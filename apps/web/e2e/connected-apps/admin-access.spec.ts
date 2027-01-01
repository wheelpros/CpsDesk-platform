import { ACCESS_SCOPES } from "@cpsdesk/contracts";
import { expectNoViolations } from "../support/accessibility";
import { agencyUrl, sessionFile } from "../support/environment";
import { expect, test } from "../support/fixtures";
import { findArea, openClaudeAreas } from "./area-picker";
import { mockConnectedApps } from "./connected-apps-mock";

const copy = {
  en: {
    subdomain: "acme",
    save: "Save",
    saved: "Settings saved",
    staff:
      "Invite and edit staff, change managers or emails, activate or deactivate accounts, and see or hand over their work",
    permissions: "Change permissions for roles and individual staff members",
    deletion: "Permanently delete project phases, their files and assignments",
  },
  ar: {
    subdomain: "beta",
    save: "حفظ",
    saved: "تم حفظ الإعدادات",
    staff:
      "دعوة الموظفين وتعديل بياناتهم وتغيير مديريهم أو عناوين بريدهم، وتفعيل حساباتهم أو تعطيلها، والاطلاع على ما يتولونه أو تسليمه لغيرهم",
    permissions: "تغيير صلاحيات الأدوار والموظفين الأفراد",
    deletion: "حذف مراحل المشاريع وملفاتها وتكليفاتها نهائيًا",
  },
} as const;

for (const lang of ["en", "ar"] as const) {
  const m = copy[lang];
  const settings = agencyUrl(m.subdomain, "/settings/connected-apps");

  test.describe(`Connected apps, ${lang}`, () => {
    test.use({ locale: lang, storageState: sessionFile(m.subdomain) });

    test("keeps staff, permission and phase deletion approvals separate for each app", async ({
      page,
    }) => {
      const sent = await mockConnectedApps(page, { available: [...ACCESS_SCOPES] });
      await page.goto(settings);
      const areas = await openClaudeAreas(page, lang);
      for (const name of [m.staff, m.permissions, m.deletion]) {
        await expect(await findArea(areas, lang, name)).not.toBeChecked();
      }
      await (await findArea(areas, lang, m.staff)).press("Space");
      await page.keyboard.press("Escape");
      await page.getByRole("button", { name: m.save, exact: true }).click();
      await expect(page.getByText(m.saved)).toBeVisible();
      expect(sent[0]?.body).toMatchObject({
        applications: expect.arrayContaining([
          { id: "cpsdesk-claude", access: ["staff:write"] },
          { id: "cpsdesk-chatgpt", access: [] },
        ]),
      });
      await expectNoViolations(page);
    });
  });
}
