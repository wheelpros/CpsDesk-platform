import { expect, test, type Page } from "../support/fixtures";
import { expectNoViolations } from "../support/accessibility";
import { agencyUrl } from "../support/environment";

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
  test.skip(({ isMobile }) => !isMobile, "a desktop shows both side by side");

  test("the form shows straight away, without the slideshow or its images", async ({ page }) => {
    const images: string[] = [];
    page.on("request", (request) => {
      if (request.resourceType() === "image") images.push(request.url());
    });
    await page.goto(agencyUrl("acme", "/sign-in"));
    await expect(page.getByLabel("Email")).toBeVisible();
    await expect(slideshow(page)).toBeHidden();
    expect(images.filter((url) => url.includes("slide"))).toEqual([]);
    await expectNoViolations(page);

    await page.getByRole("link", { name: "Register" }).click();
    await expect(page.getByLabel("Full Name")).toBeVisible();
  });
});
