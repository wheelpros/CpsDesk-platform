import type { Page } from "@playwright/test";

/**
 * Picks a language from the account menu's nested list the way a mouse does:
 * rest on the row, then glide across to the language. A single jump from the
 * row can close the list in right-to-left pages, which a hand never does.
 */
export async function pickLanguage(page: Page, row: RegExp, language: string) {
  await page.getByRole("menuitem", { name: row }).hover();
  const item = page.getByRole("menuitemradio", { name: language });
  const box = (await item.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 10 });
  await item.click();
}
