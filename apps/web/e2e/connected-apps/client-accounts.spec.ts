import { ACCESS_SCOPES, STAFF_ACCESS } from "@cpsdesk/contracts";
import { agencyUrl, sessionFile } from "../support/environment";
import { expect, test } from "../support/fixtures";
import { expectNoViolations } from "../support/accessibility";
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
      const claude = page.getByRole("group", {
        name: en ? /^What .?Claude.? can do$/ : /Claude.? فعله$/,
      });
      const projects = claude.getByRole("switch", {
        name: en ? "Company projects" : "مشاريع الشركة",
        exact: true,
      });
      await expect(enable).not.toBeChecked();
      await expect(projects).toHaveCount(0);
      await expect(claude.getByRole("switch")).toHaveCount(STAFF_ACCESS.length);
      await enable.press("Space");
      await expect(claude.getByRole("switch")).toHaveCount(ACCESS_SCOPES.length);
      await expect(projects).not.toBeChecked();
      await projects.press("Space");
      await expectNoViolations(page);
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
