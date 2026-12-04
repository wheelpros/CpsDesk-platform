import AxeBuilder from "@axe-core/playwright";
// The plain `test`: these check the slideshow step that the shared fixture skips.
import { expect, test, type Page } from "@playwright/test";
import { slideshowIntro } from "../support/fixtures";
import { agencyUrl, browseLikeAgencyVisitors } from "../support/environment";

test.beforeEach(async ({ context }) => {
  await browseLikeAgencyVisitors(context);
});

async function expectNoViolations(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(results.violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
}

const slideshow = (page: Page) => page.getByRole("region", { name: /Highlights|لمحات/ });

test.describe("on a desktop", () => {
  test.skip(({ isMobile }) => isMobile, "the phone shows the slideshow on its own");

  test("the slideshow sits beside the form, and its dots and pause button work", async ({
    page,
  }) => {
    await page.goto(agencyUrl("acme", "/sign-in"));
    await expect(slideshow(page)).toBeVisible();
    await expect(page.getByLabel("Email")).toBeVisible();
    await expect(page.getByText("Every project in one place")).toBeVisible();

    await page.getByRole("button", { name: "Show slide 2" }).click();
    await expect(page.getByText("Talk to your team directly")).toBeVisible();
    // The crossfade only fades the old slide out, so it leaves the accessibility tree instead.
    await expect(page.locator("figure", { hasText: "Every project in one place" })).toHaveAttribute(
      "aria-hidden",
      "true",
    );
    await expect(page.getByRole("button", { name: "Show slide 2" })).toHaveAttribute(
      "aria-current",
      "true",
    );

    await page.getByRole("button", { name: "Pause the slideshow" }).click();
    await expect(page.getByRole("button", { name: "Play the slideshow" })).toBeVisible();
  });

  test("in Arabic the slideshow moves to the right, with Arabic captions", async ({ page }) => {
    await page.goto(agencyUrl("beta", "/sign-in"));
    await expect(page.getByText("كل مشاريعك في مكان واحد")).toBeVisible();
    const box = await slideshow(page).boundingBox();
    expect(box!.x).toBeGreaterThan(0);
  });

  test("meets WCAG 2.1 AA with the slideshow", async ({ page }) => {
    await page.goto(agencyUrl("acme", "/sign-up"));
    await expect(slideshow(page)).toBeVisible();
    await expectNoViolations(page);
  });
});

test.describe("on a phone", () => {
  test.skip(({ isMobile }) => !isMobile, "a desktop shows the form straight away");

  test("the slideshow comes first, the button opens the form and the arrow goes back", async ({
    page,
  }) => {
    await page.goto(agencyUrl("acme", "/sign-in"));
    await expect(slideshow(page)).toBeVisible();
    await expect(page.getByLabel("Email")).toBeHidden();
    await expectNoViolations(page);

    await slideshowIntro(page).click();
    await expect(page.getByLabel("Email")).toBeVisible();
    await expect(slideshow(page)).toBeHidden();
    await expectNoViolations(page);

    // Switching to Register keeps the form open.
    await page.getByRole("link", { name: "Register" }).click();
    await expect(page.getByLabel("Full Name")).toBeVisible();

    await page.getByRole("button", { name: "Back to the slideshow" }).click();
    await expect(slideshow(page)).toBeVisible();
    await expect(page.getByLabel("Full Name")).toBeHidden();
    await expect(slideshowIntro(page)).toHaveText("Register");
  });

  test("an error skips the slideshow so it can be read", async ({ page }) => {
    await page.goto(agencyUrl("acme", "/sign-in?error=google"));
    await expect(page.getByRole("alert")).toBeVisible();
    await expect(slideshow(page)).toBeHidden();
  });
});
