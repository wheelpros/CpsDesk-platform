import ar from "../src/locales/ar";
import de from "../src/locales/de";
import en from "../src/locales/en";
import { expectNoViolations } from "./support/accessibility";
import { agencyUrl, sessionFile } from "./support/environment";
import { expect, test } from "./support/fixtures";
import { expectNoSideScroll } from "./support/forms";

for (const { agency, locale, copy } of [
  { agency: "acme", locale: "de-DE", copy: de },
  { agency: "acme", locale: "en-US", copy: en },
  { agency: "beta", locale: "ar-EG", copy: ar },
]) {
  test.describe(locale, () => {
    test.use({ storageState: sessionFile(agency), locale, reducedMotion: "reduce" });

    test("inquiry steps show complete labels and identify a rejected step", async ({
      page,
      isMobile,
    }) => {
      if (isMobile) await page.setViewportSize({ width: 320, height: 720 });
      const { steps, title } = copy.inquiries.builder;
      const { needsFix } = copy.shared.steps;
      await page.goto(agencyUrl(agency, "/inquiries/new"));
      const nav = page.getByRole("navigation", { name: steps.label });
      await expect(nav).toBeVisible({ timeout: 15000 });
      for (const step of [steps.details, steps.questions, steps.settings, steps.preview]) {
        const label = nav.getByText(step.title, { exact: true });
        await expect(label).toBeVisible();
        expect(await label.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
      }
      const questions = nav.getByRole("button", { name: steps.questions.title });
      await questions.press("Enter");
      const current = nav.getByRole("button", { name: steps.details.title });
      await expect(current).toHaveAttribute("aria-current", "step");
      await expect(current.getByText(needsFix)).toBeVisible();
      await expect(current).toHaveAccessibleName(new RegExp(needsFix));
      await expect(page.getByLabel(title, { exact: true })).toBeFocused();
      await expectNoSideScroll(page);
      await expectNoViolations(page);
    });
  });
}

test.describe("three steps with long labels", () => {
  test.use({ storageState: sessionFile("acme"), locale: "de-DE" });

  test("German post steps fit without clipping or losing their order", async ({
    page,
    isMobile,
  }) => {
    await page.setViewportSize({ width: isMobile ? 320 : 820, height: 760 });
    await page.goto(agencyUrl("acme", "/content/new"));
    const { steps } = de.content;
    const nav = page.getByRole("navigation", { name: steps.label });
    await expect(nav).toBeVisible({ timeout: 15_000 });
    const first = nav.getByRole("button", { name: steps.post.title });
    await first.focus();
    for (const step of [steps.post, steps.team, steps.publish]) {
      const button = nav.getByRole("button", { name: step.title });
      await expect(button).toBeFocused();
      const label = button.getByText(step.title, { exact: true });
      expect(await label.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
      await expect(button).toBeInViewport({ ratio: 1 });
      await page.keyboard.press("Tab");
    }
  });
});
