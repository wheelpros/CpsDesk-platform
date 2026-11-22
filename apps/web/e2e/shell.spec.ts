import { expect, test, type Page } from "./fixtures";
import { agencyUrl, sessionFile } from "./support";

async function openMenuOnPhone(page: Page) {
  const menu = page.getByRole("button", { name: /open menu/i });
  if (await menu.isVisible()) await menu.click();
}

test.describe("Beta Studio (Arabic)", () => {
  test.use({ storageState: sessionFile("beta") });

  test("opens right-to-left in Arabic", async ({ page }) => {
    await page.goto(agencyUrl("beta"));
    await expect(page.getByRole("heading", { name: "لوحة التحكم" })).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(page.locator("html")).toHaveAttribute("lang", "ar");
  });

  test("switching language flips the direction and is remembered", async ({ page }) => {
    await page.goto(agencyUrl("beta"));
    await expect(page.getByRole("heading", { name: "لوحة التحكم" })).toBeVisible();
    const menu = page.getByRole("button", { name: "فتح القائمة" });
    if (await menu.isVisible()) await menu.click();
    await page.getByRole("button", { name: "مدير بيتا" }).click();
    await page.getByRole("menuitemradio", { name: "EN" }).click();
    await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
    await page.reload();
    await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
  });
});

test.describe("Acme Agency (English)", () => {
  test.use({ storageState: sessionFile("acme") });

  test("opens left-to-right in English", async ({ page }) => {
    await page.goto(agencyUrl("acme"));
    await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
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
    await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
    await openMenuOnPhone(page);
    await page.getByRole("link", { name: "Clients Management" }).click();
    await expect(page.getByRole("heading", { name: "Clients Management" })).toBeVisible();
    await openMenuOnPhone(page);
    await expect(page.getByRole("link", { name: "Clients Management" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });
});

test("each agency sees only its own clients", async ({ browser }) => {
  const acme = await browser.newContext({ storageState: sessionFile("acme") });
  const beta = await browser.newContext({ storageState: sessionFile("beta") });
  const acmePage = await acme.newPage();
  const betaPage = await beta.newPage();

  await acmePage.goto(agencyUrl("acme", "/clients"));
  await expect(acmePage.getByText("Northwind Trading")).toBeVisible();
  await expect(acmePage.getByText("Falcon Logistics")).toHaveCount(0);

  await betaPage.goto(agencyUrl("beta", "/clients"));
  await expect(betaPage.getByText("Falcon Logistics")).toBeVisible();
  await expect(betaPage.getByText("Northwind Trading")).toHaveCount(0);

  await acme.close();
  await beta.close();
});

test("an unknown agency address explains itself", async ({ page }) => {
  await page.goto(agencyUrl("nobody"));
  await expect(page.getByRole("alert")).toContainText("There is no agency at this address");
});
