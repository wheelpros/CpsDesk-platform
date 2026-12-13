import { expect, type Page } from "../support/fixtures";
import { agencyUrl } from "../support/environment";
import type { Copy } from "./settings-copy";

/** Opens Settings, then one section from its tile, as a person would. */
export async function openSection(page: Page, m: Copy, tile: string) {
  await page.goto(agencyUrl(m.subdomain, "/settings"));
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(m.settings);
  await page.getByRole("link", { name: new RegExp(`^${tile}`) }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(tile);
}

/** A unique word per run and project, so parallel runs never share a record. */
export const uniqueName = (prefix: string, project: string) =>
  `${prefix} ${project} ${Date.now().toString(36)}`;

export async function pngFile(page: Page) {
  const base64 = await page.evaluate(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 160;
    canvas.height = 120;
    const context = canvas.getContext("2d")!;
    context.fillStyle = "#336699";
    context.fillRect(0, 0, 160, 120);
    return canvas.toDataURL("image/png").split(",")[1]!;
  });
  return { name: "slide.png", mimeType: "image/png", buffer: Buffer.from(base64, "base64") };
}
