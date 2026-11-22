import { expect, test } from "@playwright/test";
import { agencyUrl } from "./support";

const buttonColour = (page: import("@playwright/test").Page) =>
  page
    .getByRole("button", { name: /Sign in|تسجيل الدخول/ })
    .evaluate((button) => getComputedStyle(button).backgroundColor);

test("each agency signs in under its own logo and colour", async ({ page }) => {
  await page.goto(agencyUrl("acme", "/sign-in"));
  await expect(page.getByRole("img", { name: "Acme Agency" })).toBeVisible();
  expect(await buttonColour(page)).toBe("rgb(27, 30, 58)");

  await page.goto(agencyUrl("beta", "/sign-in"));
  // No logo uploaded: the name stands in for it.
  await expect(page.getByRole("img")).toHaveCount(0);
  await expect(page.getByText("استوديو بيتا").first()).toBeVisible();
  expect(await buttonColour(page)).toBe("rgb(15, 118, 110)");
});

test.describe("in dark mode", () => {
  test.use({ colorScheme: "dark" });

  test("the agency colour is lightened to stay readable, and the dark logo is used", async ({
    page,
  }) => {
    await page.goto(agencyUrl("acme", "/sign-in"));
    const logo = page.getByRole("img", { name: "Acme Agency" });
    await expect(logo).toBeVisible();
    expect(await logo.evaluate((img: HTMLImageElement) => img.currentSrc)).toContain(
      "variant=dark",
    );
    expect(await buttonColour(page)).not.toBe("rgb(27, 30, 58)");
  });
});
