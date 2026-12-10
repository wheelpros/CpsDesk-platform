import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "../support/fixtures";
import { agencyUrl } from "../support/environment";

/* Pages with no account menu carry the theme and language switches in their top end corner. */

const html = (page: import("@playwright/test").Page) => page.locator("html");

for (const path of ["/sign-in", "/forgot-password"]) {
  test(`${path} switches theme and language from its corner, and keeps them`, async ({ page }) => {
    await page.goto(agencyUrl("acme", path));
    const theme = page.getByRole("group", { name: "Theme" });
    await expect(theme.getByRole("button", { name: "System" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await theme.getByRole("button", { name: "Dark" }).click();
    await expect(html(page)).toHaveClass(/\bdark\b/);
    await page.getByRole("button", { name: "Language: English" }).click();
    await page.getByRole("menuitemradio", { name: "العربية" }).click();
    await expect(html(page)).toHaveAttribute("dir", "rtl");

    // In Arabic the corner is on the left: the reading side's end.
    const box = (await page.getByRole("group", { name: "المظهر" }).boundingBox())!;
    expect(box.x).toBeLessThan(page.viewportSize()!.width / 2);

    await page.reload();
    await expect(html(page)).toHaveClass(/\bdark\b/);
    await expect(
      page.getByRole("group", { name: "المظهر" }).getByRole("button", { name: "داكن" }),
    ).toHaveAttribute("aria-pressed", "true");

    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    expect(results.violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
  });
}
