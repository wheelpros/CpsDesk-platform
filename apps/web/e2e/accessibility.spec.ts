import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { agencyUrl } from "../playwright.config";

const PAGES = [
  { name: "overview in Arabic", url: agencyUrl("beta"), heading: "نظرة عامة" },
  { name: "clients in Arabic", url: agencyUrl("beta", "/clients"), heading: "العملاء" },
  { name: "overview in English", url: agencyUrl("acme"), heading: "Overview" },
  { name: "clients in English", url: agencyUrl("acme", "/clients"), heading: "Clients" },
];

for (const { name, url, heading } of PAGES) {
  test(`${name} has no WCAG 2.1 AA violations`, async ({ page }) => {
    await page.goto(url);
    await expect(page.getByRole("heading", { name: heading })).toBeVisible();
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    expect(results.violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
  });
}
