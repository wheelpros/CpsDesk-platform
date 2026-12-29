import { expectNoViolations } from "../support/accessibility";
import { expect, test } from "../support/fixtures";
import { sessionFile } from "../support/environment";
import { copy, LANGUAGES } from "./settings-copy";
import { openSection, uniqueName } from "./settings-pages";

for (const lang of LANGUAGES) {
  const m = copy[lang];
  test.describe(`Settings hub and General, ${lang}`, () => {
    test.use({ locale: lang, storageState: sessionFile(m.subdomain), timezoneId: "Africa/Cairo" });

    test("the hub offers every section to the Director and meets WCAG 2.1 AA", async ({ page }) => {
      await openSection(page, m, m.general);
      await page.goBack();
      for (const tile of m.tiles) {
        await expect(page.getByRole("link", { name: new RegExp(`^${tile}`) })).toBeVisible();
      }
      await expectNoViolations(page);
    });

    test("saves company details and explains a WhatsApp number without a code", async ({
      page,
    }, info) => {
      await openSection(page, m, m.general);
      await expect(page.getByRole("heading", { name: m.company })).toBeVisible();
      const whatsapp = page.getByLabel(m.whatsapp);
      const given = await whatsapp.inputValue();
      await whatsapp.fill("0100 123 4567");
      await whatsapp.blur();
      await expect(page.getByText(m.whatsappInvalid)).toBeVisible();
      // Saved as it was: help-center.spec.ts reads it.
      await whatsapp.fill(given);
      await page.getByLabel(m.legalName).fill(uniqueName("Studio Ltd", info.project.name));
      await page.getByRole("button", { name: m.saveDetails }).click();
      await expect(page.getByText(m.detailsSaved)).toBeVisible();
      await expectNoViolations(page);
    });

    test("asks before leaving the time zone", async ({ page }) => {
      await openSection(page, m, m.general);
      // The company card loads above it; wait so the picker does not move while open.
      await expect(page.getByLabel(m.legalName)).toBeVisible();
      await expect(page.getByRole("heading", { name: m.zoneCard })).toBeVisible();
      await expect(page.getByRole("button", { name: m.saveZone })).toBeDisabled();
      await page.getByRole("combobox", { name: m.changeZone }).click();
      await page.getByPlaceholder(m.searchZones).fill("Pacific/Auckland");
      await page.getByRole("option", { name: "Pacific/Auckland" }).click();
      await page.getByRole("button", { name: m.saveZone }).click();
      const dialog = page.getByRole("alertdialog");
      await expect(dialog).toContainText("Pacific/Auckland");
      await expectNoViolations(page);
      // Answered for, not saved: other journeys share this company's day.
      await page.route("**/api/settings/time-zone", (route) =>
        route.request().method() === "PUT"
          ? route.fulfill({ json: { timeZone: "Pacific/Auckland", settled: true } })
          : route.continue(),
      );
      await dialog.getByRole("button", { name: m.saveZone }).click();
      await expect(page.getByText(m.zoneSaved)).toBeVisible();
    });
  });
}
