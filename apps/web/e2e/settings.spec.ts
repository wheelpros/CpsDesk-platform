import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "./support/fixtures";
import { agencyUrl, sessionFile } from "./support/environment";

const copy = {
  en: {
    subdomain: "acme",
    title: "Settings",
    card: "Time zone",
    change: "Change time zone",
    search: "Search time zones",
    save: "Save time zone",
    saved: /Your agency now follows/,
  },
  ar: {
    subdomain: "beta",
    title: "الإعدادات",
    card: "المنطقة الزمنية",
    change: "تغيير المنطقة الزمنية",
    search: "ابحث في المناطق الزمنية",
    save: "حفظ المنطقة الزمنية",
    saved: /أصبحت وكالتك تتبع/,
  },
} as const;

async function pickZone(page: Page, m: (typeof copy)["en" | "ar"], zone: string) {
  await page.getByRole("combobox", { name: m.change }).click();
  await page.getByPlaceholder(m.search).fill(zone);
  await page.getByRole("option", { name: zone }).click();
}

for (const lang of ["en", "ar"] as const) {
  const m = copy[lang];
  test.describe(`the Director's settings, ${lang}`, () => {
    test.use({
      locale: lang,
      storageState: sessionFile(m.subdomain),
      timezoneId: "Africa/Cairo",
    });

    test("show the zone, ask before leaving it, and meet WCAG 2.1 AA", async ({ page }) => {
      await page.goto(agencyUrl(m.subdomain, "/settings"));
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(m.title);
      await expect(page.getByRole("heading", { name: m.card })).toBeVisible();
      await expect(page.getByRole("button", { name: m.save })).toBeDisabled();
      await pickZone(page, m, "Pacific/Auckland");
      await page.getByRole("button", { name: m.save }).click();
      const dialog = page.getByRole("alertdialog");
      await expect(dialog).toContainText("Pacific/Auckland");
      const results = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
        .analyze();
      expect(results.violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
      // Answered for, not saved: other journeys share this agency's day.
      await page.route("**/api/settings/time-zone", (route) =>
        route.request().method() === "PUT"
          ? route.fulfill({ json: { timeZone: "Pacific/Auckland", settled: true } })
          : route.continue(),
      );
      await dialog.getByRole("button", { name: m.save }).click();
      await expect(page.getByText(m.saved)).toBeVisible();
    });
  });
}
