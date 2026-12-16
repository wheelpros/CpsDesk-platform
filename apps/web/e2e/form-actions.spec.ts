import ar from "../src/locales/ar/index";
import de from "../src/locales/de/index";
import en from "../src/locales/en/index";
import { agencyUrl, sessionFile } from "./support/environment";
import { expect, test } from "./support/fixtures";
import { expectFits } from "./support/forms";

for (const { agency, copy } of [
  { agency: "acme", copy: en },
  { agency: "beta", copy: ar },
]) {
  test.describe(`${agency} form actions`, () => {
    test.use({ storageState: sessionFile(agency), colorScheme: "dark", reducedMotion: "reduce" });

    for (const { path, actions } of [
      { path: "/content/new", actions: [copy.content.form.saveDraft, copy.content.form.next] },
      { path: "/inquiries/new", actions: [copy.inquiries.builder.next] },
      { path: "/forms/new", actions: [copy.forms.builder.continue] },
    ]) {
      test(`${path} keeps actions visible and in keyboard order`, async ({ page }) => {
        await page.goto(agencyUrl(agency, path));
        const button = (name: string) => page.getByRole("button", { name, exact: true });
        const cancel = button(copy.shared.cancel);
        await expect(cancel).toBeVisible({ timeout: 15_000 });
        await expect(page.locator("html")).toHaveClass(/\bdark\b/);
        await cancel.focus();
        for (const label of actions) {
          await page.keyboard.press("Tab");
          const action = button(label);
          await expect(action).toBeFocused();
          await expect(action).toBeInViewport({ ratio: 1 });
        }
        await expectFits(page);
      });
    }
  });
}

test.describe("long action labels", () => {
  test.use({ storageState: sessionFile("acme"), locale: "de-DE" });

  test("German draft and publication actions fit narrow screens", async ({ page, isMobile }) => {
    const width = isMobile ? 320 : 375;
    const { form } = de.content;
    await page.setViewportSize({ width, height: 700 });
    for (const { path, labels } of [
      { path: "/content/new", labels: [de.shared.cancel, form.saveDraft, form.next] },
      { path: "/content/new?step=publish", labels: [form.back, form.saveDraft, form.publish] },
    ]) {
      await page.goto(agencyUrl("acme", path));
      for (const name of labels) {
        const action = page.getByRole("button", { name, exact: true });
        await expect(action).toBeInViewport({ ratio: 1, timeout: 15_000 });
        const bounds = await action.boundingBox();
        expect(bounds!.x).toBeGreaterThanOrEqual(8);
        expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(width - 8);
      }
    }
  });
});
