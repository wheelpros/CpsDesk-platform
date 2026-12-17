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
    branding: "Change the agency logo and manage sign-in slides",
    photo: "Change your own profile photo",
    images: "Add pictures from links to content drafts you can edit",
  },
  ar: {
    subdomain: "beta",
    save: "حفظ",
    saved: "تم حفظ الإعدادات",
    claudeAreas: /Claude.? فعله$/,
    branding: "تغيير شعار الوكالة وإدارة شرائح تسجيل الدخول",
    photo: "تغيير صورتك الشخصية",
    images: "إضافة صور من روابط إلى مسودات المحتوى التي يمكنك تعديلها",
  },
} as const;
for (const lang of ["en", "ar"] as const) {
  const m = copy[lang];
  const settings = agencyUrl(m.subdomain, "/settings/connected-apps");
  test.describe(`Connected apps, ${lang}`, () => {
    test.use({ locale: lang, storageState: sessionFile(m.subdomain) });
    test("image permissions are separate and start off for each app", async ({ page }) => {
      const sent = await mockConnectedApps(page, { available: [...ACCESS_SCOPES] });
      await page.goto(settings);
      const areas = page.getByRole("group", { name: m.claudeAreas });
      for (const name of [m.branding, m.photo, m.images]) {
        await expect(areas.getByRole("switch", { name })).not.toBeChecked();
      }
      await areas.getByRole("switch", { name: m.photo }).press("Space");
      await page.getByRole("button", { name: m.save, exact: true }).click();
      await expect(page.getByText(m.saved)).toBeVisible();
      expect(sent[0]?.body).toMatchObject({
        applications: expect.arrayContaining([
          { id: "cpsdesk-claude", access: ["profile_photo:write"] },
          { id: "cpsdesk-chatgpt", access: [] },
        ]),
      });
      await expectNoViolations(page);
    });
  });
}
