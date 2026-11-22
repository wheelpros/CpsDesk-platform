import { expect, test, type Page } from "@playwright/test";
import { agencyUrl } from "../playwright.config";

async function openMenuOnPhone(page: Page, label: RegExp) {
  const menu = page.getByRole("button", { name: label });
  if (await menu.isVisible()) await menu.click();
}

test("an Arabic agency opens right-to-left in Arabic", async ({ page }) => {
  await page.goto(agencyUrl("beta"));
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.locator("html")).toHaveAttribute("lang", "ar");
  await expect(page.getByRole("heading", { name: "نظرة عامة" })).toBeVisible();
});

test("an English agency opens left-to-right in English", async ({ page }) => {
  await page.goto(agencyUrl("acme"));
  await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
  await expect(page.getByRole("heading", { name: "Overview" })).toBeVisible();
});

test("switching language flips the direction and is remembered", async ({ page }) => {
  await page.goto(agencyUrl("beta"));
  await page.getByRole("button", { name: "English" }).click();
  await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
  await page.reload();
  await expect(page.getByRole("heading", { name: "Overview" })).toBeVisible();
});

test("each agency sees only its own clients", async ({ page }) => {
  await page.goto(agencyUrl("acme", "/clients"));
  await expect(page.getByText("Northwind Trading")).toBeVisible();
  await expect(page.getByText("Falcon Logistics")).toHaveCount(0);

  await page.goto(agencyUrl("beta", "/clients"));
  await expect(page.getByText("Falcon Logistics")).toBeVisible();
  await expect(page.getByText("Northwind Trading")).toHaveCount(0);
});

test("adding a client shows it in the list", async ({ page }, testInfo) => {
  const name = `Client ${testInfo.project.name} ${Date.now()}`;
  await page.goto(agencyUrl("acme", "/clients"));
  await page.getByLabel("Client name").fill(name);
  await page.getByRole("button", { name: "Add client" }).click();
  await expect(page.getByText("Client added.")).toBeVisible();
  await expect(page.getByText(name)).toBeVisible();
});

test("an empty name is refused with a reason", async ({ page }) => {
  await page.goto(agencyUrl("acme", "/clients"));
  await page.getByRole("button", { name: "Add client" }).click();
  await expect(page.getByRole("alert")).toHaveText("Enter the client's name.");
});

test("navigation works from the menu on any screen size", async ({ page }) => {
  await page.goto(agencyUrl("acme"));
  await expect(page.getByRole("heading", { name: "Overview" })).toBeVisible();
  await openMenuOnPhone(page, /open menu/i);
  await page.getByRole("link", { name: "Clients" }).click();
  await expect(page.getByRole("heading", { name: "Clients" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Clients" })).toHaveAttribute("aria-current", "page");
});

test("an unknown agency address explains itself", async ({ page }) => {
  await page.goto(agencyUrl("nobody"));
  await expect(page.getByRole("alert")).toContainText("There is no agency at this address");
});
