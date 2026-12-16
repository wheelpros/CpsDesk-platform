import { expect, type Page } from "./fixtures";
import { agencyUrl, DEMO_PASSWORD } from "./environment";

export async function signInAsClient(
  page: Page,
  subdomain: string,
  email: string,
  landing: string,
) {
  await page.goto(agencyUrl(subdomain, "/sign-in"));
  await page.locator("input[type=email]").fill(email);
  await page.locator("input[type=password]").fill(DEMO_PASSWORD);
  await page.locator("button[type=submit]").click();
  await expect(page.getByRole("heading", { level: 1, name: landing })).toBeVisible();
}

/** Toasts sit at the top, on the side a line of text ends. */
export async function expectToastAt(page: Page, side: "left" | "right") {
  const toaster = page.locator("[data-sonner-toaster]");
  await expect(toaster).toHaveAttribute("data-y-position", "top");
  await expect(toaster).toHaveAttribute("data-x-position", side);
  // axe would otherwise measure the toast's colours halfway through its fade-in.
  await toaster.evaluate((el) =>
    Promise.all(el.getAnimations({ subtree: true }).map((animation) => animation.finished)),
  );
}

/** A tiny PNG, made in the page so no file has to live in the repo. */
export async function pngFile(
  page: Page,
): Promise<{ name: string; mimeType: string; buffer: Buffer }> {
  const base64 = await page.evaluate(() => {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 64;
    const context = canvas.getContext("2d")!;
    context.fillStyle = "#336699";
    context.fillRect(0, 0, 64, 64);
    return canvas.toDataURL("image/png").split(",")[1]!;
  });
  return { name: "me.png", mimeType: "image/png", buffer: Buffer.from(base64, "base64") };
}

/** How much of the page's width its content leaves unused, and how far it spills over. */
export async function widthOf(page: Page) {
  return page.getByRole("main").evaluate((main) => {
    const style = getComputedStyle(main);
    const room =
      main.clientWidth - parseFloat(style.paddingInlineStart) - parseFloat(style.paddingInlineEnd);
    const content = main.querySelector("section")!.getBoundingClientRect().width;
    return { unused: Math.round(room - content), overflow: main.scrollWidth - main.clientWidth };
  });
}
