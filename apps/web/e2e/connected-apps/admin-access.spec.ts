import { ACCESS_SCOPES } from "@cpsdesk/contracts";
import { expectNoViolations } from "../support/accessibility";
import { agencyUrl, sessionFile } from "../support/environment";
import { expect, test } from "../support/fixtures";
import { mockConnectedApps } from "./connected-apps-mock";

const copy = {
  en: {
    subdomain: "acme",
    save: "Save",
    saved: "Settings saved",
    claudeAreas: /^What .?Claude.? can do$/,
    staff: "Invite and edit staff, change managers and activate or deactivate accounts",
    permissions: "Change permissions for roles and individual staff members",
    deletion: "Permanently delete project phases, their files and assignments",
  },
  ar: {
    subdomain: "beta",
    save: "حفظ",
    saved: "تم حفظ الإعدادات",
    claudeAreas: /Claude.? فعله$/,
    staff: "دعوة الموظفين وتعديل بياناتهم وتغيير مديريهم وتفعيل حساباتهم أو تعطيلها",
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
      const areas = page.getByRole("group", { name: m.claudeAreas });
      for (const name of [m.staff, m.permissions, m.deletion]) {
        await expect(areas.getByRole("switch", { name })).not.toBeChecked();
      }
      await areas.getByRole("switch", { name: m.staff }).press("Space");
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
