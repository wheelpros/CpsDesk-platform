import ar from "../src/locales/ar/index";
import de from "../src/locales/de/index";
import en from "../src/locales/en/index";
import { agencyUrl, sessionFile } from "./support/environment";
import { expect, test, type Locator } from "./support/fixtures";
import { expectFits } from "./support/forms";

for (const { agency, copy } of [
  { agency: "acme", copy: en },
  { agency: "beta", copy: ar },
]) {
  test.describe(`${agency} form actions`, () => {
    test.use({ storageState: sessionFile(agency), colorScheme: "dark", reducedMotion: "reduce" });

    for (const { path, cancelRole, actions } of [
      {
        path: "/content/new",
        cancelRole: "link",
        actions: [copy.workForm.saveDraft, copy.shared.steps.next],
      },
      { path: "/inquiries/new", cancelRole: "link", actions: [copy.shared.steps.next] },
      { path: "/forms/new", cancelRole: "button", actions: [copy.forms.builder.continue] },
    ] as const) {
      test(`${path} keeps actions visible and in keyboard order`, async ({ page }) => {
        await page.goto(agencyUrl(agency, path));
        const button = (name: string) => page.getByRole("button", { name, exact: true });
        const cancel = page.getByRole(cancelRole, { name: copy.shared.cancel, exact: true });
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
    const { form, steps } = de.content;
    const { saveDraft } = de.workForm;
    const { back, next } = de.shared.steps;
    await page.setViewportSize({ width, height: 700 });
    const expectActions = async (actions: Locator[]) => {
      for (const action of actions) {
        await expect(action).toBeInViewport({ ratio: 1, timeout: 15_000 });
        const bounds = await action.boundingBox();
        expect(bounds!.x).toBeGreaterThanOrEqual(8);
        expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(width - 8);
      }
    };
    const button = (name: string) => page.getByRole("button", { name, exact: true });
    const cancel = page.getByRole("link", { name: de.shared.cancel, exact: true });

    // A new form opens on its first step, whatever the address says.
    await page.goto(agencyUrl("acme", "/content/new?step=publish"));
    await expectActions([cancel, button(saveDraft), button(next)]);

    await page.getByRole("combobox", { name: form.client }).click();
    await page.getByRole("option", { name: form.publicClient }).click();
    await page.getByLabel(form.title, { exact: true }).fill("Langer Titel");
    await page.getByRole("button", { name: steps.publish.title }).click();
    await expectActions([button(back), button(saveDraft), button(form.publish)]);
  });
});
