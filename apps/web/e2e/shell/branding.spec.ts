import { expect, test } from "../support/fixtures";
import { agencyUrl } from "../support/environment";

const buttonColour = (page: import("@playwright/test").Page) =>
  page
    .getByRole("button", { name: /Log In|تسجيل الدخول/ })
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

test("the browser tab shows each agency's own initial", async ({ page }) => {
  const icon = page.locator('link[rel="icon"]');
  await page.goto(agencyUrl("acme", "/sign-in"));
  await expect(icon).toHaveAttribute("href", /^data:image\/svg.*%3EA%3C%2Ftext/);

  await page.goto(agencyUrl("beta", "/sign-in"));
  await expect(icon).toHaveAttribute("href", /^data:image\/svg.*%230f766e.*%3EB%3C%2Ftext/);
});

test.describe("in dark mode", () => {
  test.use({ colorScheme: "dark" });

  test("the agency colour is lightened to stay readable, and the dark logo is used", async ({
    page,
  }) => {
    await page.goto(agencyUrl("acme", "/forgot-password"));
    const logo = page.getByRole("img", { name: "Acme Agency" });
    await expect(logo).toBeVisible();
    expect(await logo.evaluate((img: HTMLImageElement) => img.currentSrc)).toContain(
      "variant=dark",
    );
    const send = page.getByRole("button", { name: "Send reset link" });
    expect(await send.evaluate((button) => getComputedStyle(button).backgroundColor)).not.toBe(
      "rgb(27, 30, 58)",
    );
  });

  test("Log In and Register follow the dark theme too", async ({ page }) => {
    for (const path of ["/sign-up", "/sign-in"]) {
      await page.goto(agencyUrl("acme", path));
      const logo = page.getByRole("img", { name: "Acme Agency" });
      await expect(logo).toBeVisible();
      expect(await logo.evaluate((img: HTMLImageElement) => img.currentSrc)).toContain(
        "variant=dark",
      );
      expect(
        await page.locator("html").evaluate((html) => getComputedStyle(html).colorScheme),
      ).toBe("dark");
      expect(await page.locator("main").evaluate((m) => getComputedStyle(m).color)).toBe(
        "rgb(232, 235, 242)",
      );
    }
    expect(await buttonColour(page)).not.toBe("rgb(27, 30, 58)");
  });
});
