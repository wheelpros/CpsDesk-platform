import { isolate } from "../../src/shared/lib/bidi";
import { expectNoViolations } from "../support/accessibility";
import { expect, test } from "../support/fixtures";
import { sessionFile } from "../support/environment";
import { copy, LANGUAGES } from "./settings-copy";
import { openSection, pngFile, uniqueName } from "./settings-pages";

for (const lang of LANGUAGES) {
  const m = copy[lang];
  test.describe(`Settings branding and sign-in slides, ${lang}`, () => {
    test.use({ locale: lang, storageState: sessionFile(m.subdomain) });

    test("previews a brand colour in both themes before saving it", async ({ page }) => {
      await openSection(page, m, m.branding);
      await page.getByLabel(m.colour, { exact: true }).fill("#0e7c66");
      await expect(page.getByText(m.preview)).toBeVisible();
      await expectNoViolations(page);
      // Answered for, not saved: every journey on this company wears its colour.
      await page.route("**/api/settings/branding/color", (route) =>
        route.fulfill({ json: { color: "#0e7c66", logoUrl: null, logoDarkUrl: null } }),
      );
      await page.getByRole("button", { name: m.saveColour }).click();
      await expect(page.getByText(m.colourSaved)).toBeVisible();
    });

    test("adds a slide with a picture and caption, then removes it", async ({ page }, info) => {
      // acme keeps its built-in slides for the sign-in slideshow journey.
      test.skip(m.subdomain === "acme", "only on beta");
      const title = uniqueName("Slide", info.project.name);
      await openSection(page, m, m.signIn);
      await page.getByRole("button", { name: m.addSlide }).click();
      const dialog = page.getByRole("dialog");
      await dialog.locator("input[type=file]").setInputFiles(await pngFile(page));
      await dialog.getByLabel(m.caption).fill(title);
      await expectNoViolations(page);
      await dialog.getByRole("button", { name: m.addConfirm }).click();
      await expect(page.getByText(m.slideAdded)).toBeVisible();
      const preview = page.getByRole("alertdialog");
      await expect(preview.getByRole("button", { name: "تسجيل الخروج للمعاينة" })).toBeVisible();
      await preview.getByRole("button", { name: "البقاء هنا" }).click();
      await page.getByRole("button", { name: m.removeSlide(isolate(title)) }).click();
      await page.getByRole("alertdialog").getByRole("button", { name: m.removeConfirm }).click();
      await expect(page.getByRole("button", { name: m.removeSlide(isolate(title)) })).toHaveCount(
        0,
      );
    });
  });
}
