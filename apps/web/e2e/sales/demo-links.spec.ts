import type { DemoLinkList } from "@cpsdesk/contracts";
import en from "../../src/locales/en/common.json" with { type: "json" };
import { latestEmailTo, sessionFile } from "../support/environment";
import { expect, test, type Page } from "../support/fixtures";
import { expectFits, fill, isPhone, unique } from "../support/portal";
import { DESK, forgetRequest, m, salesUrl } from "./sales-desk";

const { demos, industries, samples } = m;
/** A copy is filled through the real API, which takes a slow machine a while. */
const COPY_READY_MS = 90_000;

const dialog = (page: Page) => page.getByRole("dialog");
const row = (page: Page, company: string) =>
  page.getByRole("row").or(page.getByRole("listitem")).filter({ hasText: company });

test.use({ storageState: sessionFile(DESK) });

test("makes a demo by hand, gives it more time, stops it and deletes it", async ({
  page,
  context,
  request,
}, info) => {
  test.setTimeout(COPY_READY_MS * 2);
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  const company = unique("Haddad");
  const email = `lina.${crypto.randomUUID()}@haddad.example`;
  const startedAt = new Date();
  const choose = async (action: string) => {
    await row(page, company).getByRole("button").click();
    const role = isPhone(info) ? "button" : "menuitem";
    await page.getByRole(role, { name: action, exact: true }).click();
  };

  await page.goto(salesUrl());
  await page.getByRole("link", { name: m.nav.demos }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(m.nav.demos);
  await expectFits(page);

  await page.getByRole("button", { name: demos.new }).click();
  await page.getByRole("button", { name: demos.form.submit }).click();
  await expect(page.getByText(demos.errors.visitorName)).toBeVisible();
  await expectFits(page);
  await page.getByLabel(demos.form.visitorName, { exact: true }).fill("Lina Haddad");
  await page.getByLabel(demos.form.company, { exact: true }).fill(company);
  await page.getByLabel(demos.form.email).fill(email);
  await page.getByRole("combobox", { name: demos.form.industry }).click();
  await page.getByPlaceholder(demos.form.searchIndustry).fill("rest");
  await expectFits(page);
  await page.getByRole("option", { name: industries.restaurants }).click();
  await expect(dialog(page)).toContainText(
    fill(demos.form.sample, { sample: samples.marketing_agency }),
  );
  await page.getByRole("button", { name: demos.form.submit }).click();

  const link = page.getByLabel(demos.link.label);
  await expect(link).toHaveValue(/\/try\/.+/);
  await expect(dialog(page)).toContainText("Lina Haddad");
  await expect(dialog(page)).toContainText(email);
  await expectFits(page);
  await page.getByRole("button", { name: demos.link.email }).click();
  await expect(page.getByRole("button", { name: demos.link.emailed })).toBeDisabled();
  const letter = await latestEmailTo(request, email, startedAt);
  expect(letter.text).toContain(await link.inputValue());
  await page.getByRole("button", { name: demos.link.copy }).click();
  await expect(page.getByText(demos.link.copied)).toBeVisible();
  const address = await link.inputValue();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(address);
  await page.getByRole("button", { name: en.shared.close }).first().click();
  await expect(dialog(page)).toHaveCount(0);

  const demo = row(page, company);
  await expect(demo).toContainText(demos.states.not_opened, { timeout: COPY_READY_MS });
  await expectFits(page);

  await choose(demos.show.action);
  await expect(link).toHaveValue(address);
  await expectFits(page);
  await page.getByRole("button", { name: en.shared.close }).first().click();

  await choose(demos.extend.action);
  await page.getByLabel(demos.extend.days).fill("3");
  await page.getByRole("button", { name: demos.extend.action }).click();
  await expect(page.getByText(demos.extend.done)).toBeVisible();

  await choose(demos.stop.action);
  await page.getByRole("button", { name: demos.stop.action, exact: true }).click();
  await expect(page.getByText(demos.stop.done)).toBeVisible();
  await expect(demo).toContainText(demos.states.stopped);

  await choose(demos.remove.action);
  await page.getByLabel(fill(en.shared.typeToConfirm, { word: "DELETE" })).fill("DELETE");
  await expectFits(page);
  await page.getByRole("button", { name: demos.remove.action, exact: true }).click();
  await expect(page.getByText(demos.remove.done)).toBeVisible();
  await expect(demo).toHaveCount(0);

  await page.getByRole("link", { name: m.nav.requests }).click();
  await page.getByRole("searchbox").fill(company);
  await expect(row(page, company)).toContainText(m.requests.status.demo_sent);
  await forgetRequest(page, encodeURIComponent(company));
});

test("says so when the demo site isn't answering, and tries again", async ({ page }) => {
  const down = { error: { code: "demo_site_down", message: "" } };
  await page.route("**/api/sales/demos*", (route) => route.fulfill({ status: 409, json: down }));
  await page.goto(salesUrl("/demo-links"));
  await expect(page.getByRole("alert")).toHaveText(demos.errors.siteDown);
  await expectFits(page);

  const none: DemoLinkList = { items: [], total: 0, page: 1, pageSize: 10, active: 0, limit: 20 };
  await page.unroute("**/api/sales/demos*");
  await page.route("**/api/sales/demos*", (route) => route.fulfill({ json: none }));
  await page.getByRole("button", { name: en.shared.tryAgain }).click();
  await expect(page.getByText(demos.emptyTitle)).toBeVisible();
  await expectFits(page);
});
