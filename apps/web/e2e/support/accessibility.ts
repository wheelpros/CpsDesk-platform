import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "./fixtures";

export async function expectNoViolations(page: Page) {
  // Colours are only right once fades are over. Endless ones (skeletons) are left out, and
  // a toast that leaves meanwhile cancels its own animation.
  await page.evaluate(() =>
    Promise.all(
      document
        .getAnimations()
        .filter((a) => a.effect?.getComputedTiming().endTime !== Infinity)
        .map((a) => a.finished.catch(() => undefined)),
    ),
  );
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(
    results.violations.map(
      (v) => `${v.id}: ${v.nodes.map((n) => `${n.target} ${n.failureSummary}`).join(" | ")}`,
    ),
  ).toEqual([]);
}
