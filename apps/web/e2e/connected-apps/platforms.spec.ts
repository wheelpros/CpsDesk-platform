import { expectNoViolations } from "../support/accessibility";
import { agencyUrl, sessionFile } from "../support/environment";
import { expect, test } from "../support/fixtures";
import { findArea, openClaudeAreas } from "./area-picker";
import { mockConnectedApps } from "./connected-apps-mock";

const copy = {
  en: {
    subdomain: "acme",
    group: "Allowed apps",
    direct: /Only direct connections/,
    combined: /2 connections/,
    warning: /Directory.*Registration could not be verified/,
    combine: /Use both methods for .*Claude/,
    save: "Save",
    saved: "Settings saved",
    ended: "2 connections ended",
    projects: "Projects and phases",
    app: "App",
  },
  ar: {
    subdomain: "beta",
    group: "التطبيقات المسموح بها",
    direct: /يُسمح بالاتصال المباشر فقط/,
    combined: /اتصالان/,
    warning: /اتصال عبر الدليل.*تعذّر التحقق من التسجيل/,
    combine: /استخدام الطريقتين لتطبيق .*Claude/,
    save: "حفظ",
    saved: "تم حفظ الإعدادات",
    ended: "تم إنهاء اتصالين",
    projects: "المشاريع والمراحل",
    app: "التطبيق",
  },
};

for (const lang of ["en", "ar"] as const) {
  const m = copy[lang];
  const settings = agencyUrl(m.subdomain, "/settings/connected-apps");

  test.describe(`Platform controls, ${lang}`, () => {
    test.use({ locale: lang, storageState: sessionFile(m.subdomain) });

    test("two switches group connections and preserve the untouched platform", async ({ page }) => {
      const sent = await mockConnectedApps(page, { directory: true });
      await page.goto(settings);
      const apps = page.getByRole("group", { name: m.group });
      await expect(apps.getByRole("switch")).toHaveCount(2);
      const chat = apps.getByRole("switch", { name: "ChatGPT", exact: true });
      const claude = apps.getByRole("switch", { name: "Claude", exact: true });
      await expect(chat).toHaveAccessibleDescription(m.combined);
      await expect(chat).toHaveAccessibleDescription(m.warning);
      await expect(claude).toHaveAccessibleDescription(m.direct);
      await expectNoViolations(page);

      const team = page.locator('[aria-labelledby="connected-apps-team"]');
      await team.getByRole("combobox", { name: m.app }).click();
      await page.getByRole("option", { name: /ChatGPT/ }).click();
      const rows = team.getByRole("listitem");
      await expect(rows).toHaveCount(2);
      await expect(rows.filter({ hasText: "ChatGPT via CpsDesk" })).toHaveCount(1);
      await chat.press("Space");
      await page.getByRole("button", { name: m.save, exact: true }).click();
      const dialog = page.getByRole("alertdialog");
      await expect(dialog).toBeVisible();
      expect(sent).toEqual([]);
      await dialog.getByRole("button", { name: m.save }).click();
      await expect(page.getByText(m.ended)).toBeVisible();
      await expect(claude).toHaveAccessibleDescription(m.direct);
      expect(sent[0]?.body).toMatchObject({
        applications: [{ id: "cpsdesk-claude", methods: "preserve", access: [] }],
      });

      await expect(chat).not.toBeChecked();
      await chat.click();
      const save = page.getByRole("button", { name: m.save, exact: true });
      await save.click();
      await expect(save).toBeDisabled();
      expect(sent[1]?.body).toMatchObject({
        applications: [
          { id: "cpsdesk-claude", methods: "preserve", access: [] },
          { id: "cpsdesk-chatgpt", methods: "both", access: [] },
        ],
      });
    });

    test("edits an earlier approval without allowing the other method", async ({ page }) => {
      const sent = await mockConnectedApps(page, { directory: true, available: ["projects:read"] });
      await page.goto(settings);
      const panel = await openClaudeAreas(page, lang);
      await (await findArea(panel, lang, m.projects)).click();
      await page.keyboard.press("Escape");
      await page.getByRole("button", { name: m.save, exact: true }).click();
      await expect(page.getByText(m.saved)).toBeVisible();
      await expect(page.getByRole("button", { name: m.combine })).toBeVisible();
      expect(sent[0]?.body).toMatchObject({
        applications: [
          { id: "cpsdesk-chatgpt", methods: "both", access: [] },
          { id: "cpsdesk-claude", methods: "single", access: ["projects:read"] },
        ],
      });
    });

    test("explicitly shares one area selection across both methods", async ({ page }) => {
      const sent = await mockConnectedApps(page, { directory: true, available: ["projects:read"] });
      await page.goto(settings);
      const save = page.getByRole("button", { name: m.save, exact: true });
      const combine = page.getByRole("button", { name: m.combine });
      await expect(save).toBeDisabled();
      await combine.click();
      await expect(save).toBeEnabled();
      await expect(combine).toHaveCount(0);
      const panel = await openClaudeAreas(page, lang);
      await (await findArea(panel, lang, m.projects)).click();
      await page.keyboard.press("Escape");
      await save.click();
      await expect(page.getByText(m.saved)).toBeVisible();
      await expect(save).toBeDisabled();
      await expect(combine).toHaveCount(0);
      expect(sent[0]?.body).toMatchObject({
        applications: [
          { id: "cpsdesk-chatgpt", methods: "both", access: [] },
          { id: "cpsdesk-claude", methods: "both", access: ["projects:read"] },
        ],
      });
    });
  });
}
