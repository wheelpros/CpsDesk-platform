import auth from "../../src/locales/en/auth.json" with { type: "json" };
import en from "../../src/locales/en/common.json" with { type: "json" };
import { sessionFile } from "../support/environment";
import { expect, test, type Page } from "../support/fixtures";
import { expectFits, fill } from "../support/portal";
import { DESK, forgetRequest, m, salesUrl, sendRequest } from "./sales-desk";

const { requests } = m;

const panel = (page: Page) => page.getByRole("dialog");
const row = (page: Page, name: string) =>
  page.getByRole("row").or(page.getByRole("listitem")).filter({ hasText: name });

test.use({ storageState: sessionFile(DESK) });

test("a request arrives, is followed up, noted and deleted", async ({ page, request }) => {
  const { name, message } = await sendRequest(request);

  await page.goto(salesUrl());
  await expect(page).toHaveURL(/\/demo-requests$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(m.nav.requests);
  await page.getByRole("searchbox").fill(name);
  await expect(page).toHaveURL(/q=/);
  await expect(row(page, name)).toContainText(requests.status.new);
  await expect(row(page, name)).toContainText(m.industries.law_firm);
  await expectFits(page);

  await row(page, name).getByRole("button", { name }).click();
  await expect(panel(page)).toContainText(message!);
  await expect(panel(page).getByRole("link", { name: requests.write })).toHaveAttribute(
    "href",
    "mailto:layla@haddad.example",
  );
  await expectFits(page);

  await panel(page).getByRole("button", { name: requests.status.contacted }).click();
  await expect(page.getByText(requests.statusSaved)).toBeVisible();
  await expect(
    panel(page).getByRole("button", { name: requests.status.contacted }),
  ).toHaveAttribute("aria-pressed", "true");

  const note = panel(page).getByLabel(requests.note.label);
  await note.fill("Call after five");
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: en.shared.stay }).click();
  await panel(page).getByRole("button", { name: requests.note.save }).click();
  await expect(page.getByText(requests.note.saved)).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(panel(page)).toHaveCount(0);

  await page.reload();
  await expect(row(page, name)).toContainText(requests.status.contacted);
  await row(page, name).getByRole("button", { name }).click();
  await expect(note).toHaveValue("Call after five");

  await panel(page).getByRole("button", { name: requests.delete.action }).click();
  await page.getByLabel(fill(en.shared.typeToConfirm, { word: "DELETE" })).fill("DELETE");
  await expectFits(page);
  await page.getByRole("alertdialog").getByRole("button", { name: requests.delete.action }).click();
  await expect(page.getByText(requests.delete.done)).toBeVisible();
  await expect(page.getByText(requests.noMatch)).toBeVisible();
});

test("the status filter stays in the address and counts each status", async ({ page, request }) => {
  const { name } = await sendRequest(request);
  await page.goto(salesUrl(`/demo-requests?q=${encodeURIComponent(name)}`));
  await expect(row(page, name)).toBeVisible();

  await page.getByRole("button", { name: `${requests.status.closed} 0` }).click();
  await expect(page).toHaveURL(/status=closed/);
  await expect(page.getByText(requests.noMatch)).toBeVisible();
  await page.reload();
  await expect(page.getByText(requests.noMatch)).toBeVisible();
  await page.getByRole("button", { name: `${requests.status.new} 1` }).click();
  await expect(row(page, name)).toBeVisible();
  await forgetRequest(page, encodeURIComponent(name));
});

test("is a site of its own: no portal pages, no other language", async ({ page }) => {
  await page.goto(salesUrl("/projects"));
  await expect(page).toHaveURL(/\/demo-requests$/);
  await expect(page.locator("html")).toHaveAttribute("data-site", "sales");

  await page.getByRole("banner").getByRole("button").last().click();
  await expect(page.getByRole("menuitem", { name: auth.auth.signOut })).toBeVisible();
  await expect(page.getByText(en.preferences.language)).toHaveCount(0);
  await expectFits(page);
  await page.getByRole("menuitem", { name: en.nav.profile }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(en.nav.profile);
  await expectFits(page);
});

test.describe("signed out", () => {
  test.use({ storageState: { cookies: [], origins: [] }, locale: "ar-EG" });

  test("asks to sign in, in English, with the website's look", async ({ page }) => {
    await page.goto(salesUrl());
    await expect(page).toHaveURL(/\/sign-in/);
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.locator("html")).toHaveAttribute("data-site", "sales");
    await expectFits(page);
  });
});
