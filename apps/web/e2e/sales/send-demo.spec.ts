import type { DemoRequestPage } from "@cpsdesk/contracts";
import en from "../../src/locales/en/common.json" with { type: "json" };
import { api } from "../settings/settings-pages";
import { sessionFile } from "../support/environment";
import { expect, test, type Page } from "../support/fixtures";
import { expectFits } from "../support/portal";
import { DESK, forgetRequest, m, salesUrl, sendRequest } from "./sales-desk";

const { demos, industries, requests } = m;

const row = (page: Page, name: string) =>
  page.getByRole("row").or(page.getByRole("listitem")).filter({ hasText: name });
const field = (page: Page, label: string) => page.getByLabel(label, { exact: true });

async function closeLink(page: Page) {
  await expect(page.getByLabel(demos.link.label)).toHaveValue(/\/try\/.+/);
  await expect(page.getByText(demos.made.requestMarked)).toBeVisible();
  await expectFits(page);
  await page.getByRole("button", { name: en.shared.close }).first().click();
}

/** Its demo first: only so many can be open at once. */
async function forget(page: Page, name: string) {
  const search = encodeURIComponent(name);
  const found = await api<DemoRequestPage>(page, "GET", `/sales/requests?search=${search}`);
  for (const { demoLinkId } of found.items)
    if (demoLinkId) await api(page, "DELETE", `/sales/demos/${demoLinkId}`);
  await forgetRequest(page, search);
}

test.use({ storageState: sessionFile(DESK), permissions: ["clipboard-read", "clipboard-write"] });

test("answers a request from the list, with its details filled in", async ({ page, request }) => {
  const { name, company, email } = await sendRequest(request);
  await page.goto(salesUrl(`/demo-requests?status=new&q=${encodeURIComponent(name)}`));
  await row(page, name).getByRole("button", { name: requests.createDemo }).click();
  await expect(field(page, demos.form.visitorName)).toHaveValue(name);
  await expect(field(page, demos.form.company)).toHaveValue(company);
  await expect(field(page, demos.form.email)).toHaveValue(email);
  await expect(field(page, demos.form.industry)).toHaveText(industries.law_firm);
  await expect(field(page, demos.form.days)).toHaveValue("7");
  await expectFits(page);
  await page.getByRole("button", { name: demos.form.submit }).click();
  // The request leaves the New ones at once. Its link has to stay on screen.
  await closeLink(page);
  await expect(page.getByText(requests.noMatch)).toBeVisible();

  await page.getByRole("button", { name: `${requests.status.demo_sent} 1` }).click();
  await expect(row(page, name)).toContainText(
    new RegExp(`${demos.states.preparing}|${demos.states.not_opened}`),
  );
  await expectFits(page);
  await row(page, name).getByRole("button", { name: demos.show.action }).click();
  await expect(page.getByLabel(demos.link.label)).toHaveValue(/\/try\/.+/);
  await expect(page.getByRole("dialog")).toContainText(email);
  await expectFits(page);
  await forget(page, name);
});

test("answers a request from its panel, once the industry is chosen", async ({ page, request }) => {
  const { name } = await sendRequest(request, { industry: null, message: null, phone: null });
  await page.goto(salesUrl(`/demo-requests?q=${encodeURIComponent(name)}`));
  await row(page, name).getByRole("button", { name }).click();
  const panel = page.getByRole("dialog", { name });
  await expect(panel).toContainText(m.noIndustry);
  await panel.getByRole("button", { name: requests.createDemo }).click();
  await page.getByRole("button", { name: demos.form.submit }).click();
  await expect(page.getByText(demos.errors.industry)).toBeVisible();
  await expectFits(page);
  await field(page, demos.form.industry).click();
  await page.getByRole("option", { name: industries.consultancy }).click();
  await page.getByRole("button", { name: demos.form.submit }).click();
  await closeLink(page);

  await expect(panel).toContainText(industries.consultancy);
  await expect(panel.getByRole("button", { name: requests.status.demo_sent })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(panel.getByRole("button", { name: demos.show.action })).toBeVisible();
  await expectFits(page);
  await forget(page, name);
});
