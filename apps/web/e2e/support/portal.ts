import type { TestInfo } from "@playwright/test";
import { expect, type Page } from "./fixtures";
import { agencyUrl, DEMO_PASSWORD } from "./environment";
import { expectNoViolations } from "./accessibility";

export async function expectNoSideScroll(page: Page) {
  const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  expect(wide).toBeLessThanOrEqual(0);
}

export const expectFits = async (page: Page) => {
  await expectNoViolations(page);
  await expectNoSideScroll(page);
};

export async function signIn(page: Page, subdomain: string, email: string) {
  await page.context().clearCookies();
  await page.goto(agencyUrl(subdomain, "/sign-in"));
  await page.locator("input[type=email]").fill(email);
  await page.locator("input[type=password]").fill(DEMO_PASSWORD);
  await page.locator("button[type=submit]").click();
  await expect(page).not.toHaveURL(/sign-in/);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
}

export const isPhone = (info: TestInfo) => info.project.name === "phone";

/** One action behind a row's three dots: a menu on desktop, a sheet of buttons on a phone. */
export const rowAction = (page: Page, name: string) =>
  page
    .getByRole("menuitem", { name, exact: true })
    .or(page.getByRole("dialog").getByRole("button", { name, exact: true }));

/** A unique name per run, so the desktop and phone runs never meet. */
export const unique = (label: string) =>
  `${label} ${Date.now().toString(36)}${Math.floor(Math.random() * 1e4)}`;

export const fill = (text: string, values: Record<string, string | number>) =>
  text.replace(/\{\{(\w+)\}\}/g, (_, key: string) => String(values[key] ?? ""));
