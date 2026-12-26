import { ACCESS_SCOPES, isClientScope, STAFF_ACCESS } from "@cpsdesk/contracts";
import { agencyUrl, sessionFile } from "../support/environment";
import { expect, test } from "../support/fixtures";
import { expectNoViolations } from "../support/accessibility";
import { findArea, openClaudeAreas, summary } from "./area-picker";
import { mockConnectedApps } from "./connected-apps-mock";

for (const locale of ["en", "ar"] as const) {
  const en = locale === "en";
  const host = en ? "acme" : "beta";
  test.describe("Client settings " + locale, () => {
    test.use({ locale, storageState: sessionFile(host) });
    test("keeps client access off until the Director chooses it", async ({ page }) => {
      const sent = await mockConnectedApps(page, {
        clientAccess: false,
        available: [...ACCESS_SCOPES],
      });
      await page.goto(agencyUrl(host, "/settings/connected-apps"));
      const enable = page.getByRole("switch", {
        name: en ? "Clients can connect apps" : "يمكن للعملاء ربط التطبيقات",
      });
      const clientAreas = summary(locale, "client", ACCESS_SCOPES.filter(isClientScope).length);
      await expect(enable).not.toBeChecked();
      await expect(
        page.getByText(summary(locale, "staff", STAFF_ACCESS.length)).first(),
      ).toBeVisible();
      await expect(page.getByText(clientAreas)).toHaveCount(0);
      await enable.press("Space");
      await expect(page.getByText(clientAreas).first()).toBeVisible();
      const claude = await openClaudeAreas(page, locale);
      await claude.getByRole("tab", { name: en ? /^Client access/ : /^وصول العملاء/ }).click();
      const projects = await findArea(claude, locale, en ? "Company projects" : "مشاريع الشركة");
      await expect(projects).not.toBeChecked();
      await projects.press("Space");
      await expectNoViolations(page);
      await page.keyboard.press("Escape");
      await page.getByRole("button", { name: en ? "Save" : "حفظ", exact: true }).click();
      await expect(page.getByText(en ? "Settings saved" : "تم حفظ الإعدادات")).toBeVisible();
      expect(sent[0]?.body).toMatchObject({
        staffEnabled: true,
        clientsEnabled: true,
        applications: expect.arrayContaining([
          { id: "cpsdesk-claude", access: ["my_projects:read"] },
        ]),
      });
    });
  });
}
