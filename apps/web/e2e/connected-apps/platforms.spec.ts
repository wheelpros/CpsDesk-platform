import { expectNoViolations } from "../support/accessibility";
import { agencyUrl, sessionFile } from "../support/environment";
import { expect, test } from "../support/fixtures";
import { findArea, openClaudeAreas } from "./area-picker";
import { mockConnectedApps } from "./connected-apps-mock";

const copy = {
  en: {
    subdomain: "acme",
    group: "Allowed apps",
    connections: /1 connection/,
    warning: /Registration could not be verified/,
    save: "Save",
    saved: "Settings saved",
    ended: "1 connection ended",
    projects: "Projects and phases",
    app: "App",
  },
  ar: {
    subdomain: "beta",
    group: "التطبيقات المسموح بها",
    connections: /اتصال واحد/,
    warning: /تعذّر التحقق من التسجيل/,
    save: "حفظ",
    saved: "تم حفظ الإعدادات",
    ended: "تم إنهاء اتصال واحد",
    projects: "المشاريع والمراحل",
    app: "التطبيق",
  },
};

for (const lang of ["en", "ar"] as const) {
  const m = copy[lang];
  const settings = agencyUrl(m.subdomain, "/settings/connected-apps");

  test.describe(`Platform controls, ${lang}`, () => {
    test.use({ locale: lang, storageState: sessionFile(m.subdomain) });

    test("one switch per platform ends and allows its connections", async ({ page }) => {
      const sent = await mockConnectedApps(page, { gateway: true });
      await page.goto(settings);
      const apps = page.getByRole("group", { name: m.group });
      await expect(apps.getByRole("switch")).toHaveCount(2);
      const chat = apps.getByRole("switch", { name: "ChatGPT", exact: true });
      const claude = apps.getByRole("switch", { name: "Claude", exact: true });
      await expect(chat).toHaveAccessibleDescription(m.connections);
      await expect(chat).toHaveAccessibleDescription(m.warning);
      await expect(claude).not.toBeChecked();
      // The platforms have a switch each and nothing else to choose.
      await expect(apps.getByRole("button")).toHaveCount(0);
      await expectNoViolations(page);

      const team = page.locator('[aria-labelledby="connected-apps-team"]');
      await team.getByRole("combobox", { name: m.app }).click();
      await page.getByRole("option", { name: /ChatGPT/ }).click();
      const rows = team.getByRole("listitem");
      await expect(rows).toHaveCount(1);
      await expect(rows).toContainText("ChatGPT");

      const save = page.getByRole("button", { name: m.save, exact: true });
      await claude.click();
      await chat.press("Space");
      await save.click();
      const dialog = page.getByRole("alertdialog");
      await expect(dialog).toBeVisible();
      expect(sent).toEqual([]);
      await dialog.getByRole("button", { name: m.save }).click();
      await expect(page.getByText(m.ended)).toBeVisible();
      await expect(claude).toBeChecked();
      await expect(chat).not.toBeChecked();
      expect(sent[0]?.body).toMatchObject({
        applications: [{ id: "cpsdesk-claude", access: [] }],
      });
    });

    test("turning a platform on saves one set of areas for it", async ({ page }) => {
      const sent = await mockConnectedApps(page, { gateway: true, available: ["projects:read"] });
      await page.goto(settings);
      const save = page.getByRole("button", { name: m.save, exact: true });
      await expect(save).toBeDisabled();
      await page.getByRole("switch", { name: "Claude", exact: true }).click();
      const panel = await openClaudeAreas(page, lang);
      await (await findArea(panel, lang, m.projects)).click();
      await page.keyboard.press("Escape");
      await save.click();
      await expect(page.getByText(m.saved)).toBeVisible();
      await expect(save).toBeDisabled();
      expect(sent[0]?.body).toEqual({
        revision: 1,
        staffEnabled: true,
        applications: [
          { id: "cpsdesk-chatgpt", access: [] },
          { id: "cpsdesk-claude", access: ["projects:read"] },
        ],
      });
    });
  });
}
