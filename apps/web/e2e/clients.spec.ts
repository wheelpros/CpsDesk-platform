import type { Locator } from "@playwright/test";
import { expect, test, type Page } from "./support/fixtures";
import { expectNoViolations } from "./support/accessibility";
import { agencyUrl, sessionFile } from "./support/environment";

/**
 * An English value in an Arabic page starts where the column does, on the
 * right edge of its cell, instead of hugging the left.
 */
async function expectAlignedToInlineStart(value: Locator) {
  await expect(value).toBeVisible();
  const gap = await value.evaluate((element) => {
    const cell = element.parentElement!;
    const padding = parseFloat(getComputedStyle(cell).paddingInlineStart);
    return cell.getBoundingClientRect().right - padding - element.getBoundingClientRect().right;
  });
  expect(Math.abs(gap)).toBeLessThan(1);
}

/** A unique tag per run and project, so desktop and phone never share a record. */
const tagOf = (project: string) => `${project}-${Date.now().toString(36)}`;

/** Files a sign-up the way the Register page does, from the agency's own origin. */
async function fileSignUp(page: Page, company: string, email: string) {
  const status = await page.evaluate(
    async ([company, email]) => {
      const res = await fetch("/api/sign-up", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name: "Khalid Mansour",
          email,
          company,
          password: "khalid-passphrase-1",
          locale: "en",
        }),
      });
      return res.status;
    },
    [company, email],
  );
  expect(status).toBe(202);
}

async function inviteClient(page: Page, company: string, email: string) {
  await page.goto(agencyUrl("acme", "/clients"));
  await page.getByRole("button", { name: "Invite client" }).click();
  const dialog = page.getByRole("dialog", { name: "Invite a client" });
  await dialog.getByLabel("Company name").fill(company);
  await dialog.getByLabel("Owner's name").fill("Emma Clark");
  await dialog.getByLabel("Owner's email").fill(email);
  await dialog.getByRole("button", { name: "Send invite" }).click();
  await expect(page.getByRole("heading", { level: 2, name: company })).toBeVisible();
}

test.describe("Clients Management in English", () => {
  test.use({ storageState: sessionFile("acme") });

  test("lists waiting sign-ups above the clients, and one search box filters both", async ({
    page,
  }) => {
    await page.goto(agencyUrl("acme", "/clients"));
    await expect(page.getByRole("heading", { level: 1, name: "Clients Management" })).toBeVisible();
    await expect(page.getByText("Approve or reject new clients.")).toBeVisible();
    const pending = page.getByRole("region", { name: /Pending sign-ups/ });
    const clients = page.getByRole("region", { name: "Clients", exact: true });
    await expect(pending).toBeVisible();
    await expect(clients.getByText("Northwind Trading")).toBeVisible();
    const search = page.getByRole("searchbox", { name: "Search by company, name or email" });
    await search.fill("Brightpath");
    await expect(pending.getByText("Brightpath Studio")).toBeVisible();
    await expect(clients.getByText("No clients match “Brightpath”.")).toBeVisible();

    await page
      .getByRole("searchbox", { name: "Search by company, name or email" })
      .fill("teammate@acme");
    await expect(clients.getByText("Northwind Trading")).toBeVisible();
    await expect(clients.getByText("Blue Dune Cafe")).toHaveCount(0);
    await expect(pending).toHaveCount(0);

    await page.getByRole("searchbox").fill("nothing-like-this");
    await expect(clients.getByText("No clients match “nothing-like-this”.")).toBeVisible();
  });

  test("directors can manage stakeholders without an account merge option", async ({ page }) => {
    await page.goto(agencyUrl("acme", "/clients"));
    await page.getByRole("searchbox").fill("teammate@acme");
    await page.getByRole("link", { name: "View Northwind Trading" }).click();
    const people = page.getByRole("region", { name: "Client’s stakeholders" });
    const details = page.getByRole("region", { name: "Details", exact: true });
    await expect(details.getByText("Northwind Trading", { exact: true })).toBeVisible();
    await expect(details.getByText("Northwind Owner")).toHaveCount(0);
    await expect(details.locator('a[href^="tel:"]')).toHaveCount(1);
    await people.getByRole("button", { name: /View profile for .*Northwind Owner/ }).click();
    const owner = page.getByRole("dialog", { name: "Northwind Owner" });
    await expect(owner.getByText("Owner", { exact: true })).toBeVisible();
    await expect(owner.getByRole("link")).toHaveAttribute("href", "mailto:client@acme.test");
    await expect(owner.getByText("Date joined")).toBeVisible();
    await expect(owner.locator('a[href^="tel:"], a[href*="wa.me"]')).toHaveCount(0);
    await page.keyboard.press("Escape");
    const view = people.getByRole("button", { name: /View profile for .*Nora Teammate/ });
    await view.click();
    const teammate = page.getByRole("dialog", { name: "Nora Teammate" });
    await expect(teammate.getByText("Teammate", { exact: true })).toBeVisible();
    await expect(teammate.getByText("Active")).toBeVisible();
    await expectNoViolations(page);
    await teammate.getByRole("button", { name: "Close" }).click();
    await expect(view).toBeFocused();
    const actions = people.getByRole("button", { name: /Actions for .*Nora Teammate/ });
    await actions.click();
    await page.getByRole("menuitem", { name: "Make owner" }).click();
    const transfer = page.getByRole("alertdialog");
    await expect(transfer.getByRole("button", { name: "Make owner" })).toBeDisabled();
    await transfer.getByRole("button", { name: "Cancel" }).click();
    await actions.click();
    await page.getByRole("menuitem", { name: "Remove" }).click();
    await expect(page.getByRole("alertdialog")).toContainText("Nora Teammate");
    await page.getByRole("button", { name: "Cancel" }).click();
    await expect(people.getByRole("combobox", { name: /merge/i })).toHaveCount(0);
  });

  test("approving a sign-up makes it a client and opens its page", async ({ page }, info) => {
    const tag = tagOf(info.project.name);
    const company = `Nakheel Dental ${tag}`;
    await page.goto(agencyUrl("acme", "/clients"));
    await fileSignUp(page, company, `khalid-${tag}@nakheel.test`);
    await page.reload();
    await page.getByRole("searchbox").fill(tag);
    await page.getByRole("link", { name: `View ${company}` }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Sign-up request" })).toBeVisible();

    await page.getByRole("button", { name: "Approve" }).click();
    const confirm = page.getByRole("alertdialog", { name: "Approve sign-up" });
    await expect(confirm).toContainText(`${company} becomes a client`);
    await expectNoViolations(page);
    await confirm.getByRole("button", { name: "Approve" }).click();

    await expect(page.getByRole("heading", { level: 1, name: "Client Profile" })).toBeVisible();
    await expect(page.getByRole("heading", { level: 2, name: company })).toBeVisible();
    await expect(page.getByText(`Approved. ⁨${company}⁩ is now a client.`)).toBeVisible();
  });

  test("a rejected sign-up leaves the queue", async ({ page }, info) => {
    const tag = tagOf(info.project.name);
    const company = `Turned Away ${tag}`;
    await page.goto(agencyUrl("acme", "/clients"));
    await fileSignUp(page, company, `away-${tag}@away.test`);
    await page.reload();
    await page.getByRole("searchbox").fill(tag);
    await page.getByRole("link", { name: `View ${company}` }).click();
    await page.getByRole("button", { name: "Reject" }).click();
    await page.getByRole("alertdialog").getByRole("button", { name: "Reject" }).click();
    await expect(page).toHaveURL(agencyUrl("acme", "/clients"));
    await page.getByRole("searchbox").fill(tag);
    await expect(page.getByRole("link", { name: `View ${company}` })).toHaveCount(0);
  });

  test("inviting a client, editing it, keeping a note and building its team", async ({
    page,
  }, info) => {
    const tag = tagOf(info.project.name);
    const company = `Riverside Dental ${tag}`;
    await inviteClient(page, company, `emma-${tag}@riverside.test`);
    const people = page.getByRole("region", { name: "Client’s stakeholders" });
    await expect(people.getByText("Invited")).toBeVisible();
    await people.getByRole("button", { name: /View profile/ }).click();
    const invited = page.getByRole("dialog", { name: "Emma Clark" });
    await expect(invited.getByText("Pending")).toBeVisible();
    await expect(invited.getByText("Date joined")).toHaveCount(0);
    await page.keyboard.press("Escape");
    await expect(
      page.getByRole("heading", { name: "Monthly Schedule", exact: true }),
    ).toBeVisible();
    await expect(page.getByRole("heading", { name: /Forms assigned/ })).toBeVisible();

    await page.getByRole("button", { name: "Edit details" }).click();
    const help = page.getByRole("button", { name: "About the legal name" });
    if (info.project.name === "phone") await help.tap();
    else await help.hover();
    await expect(page.getByRole("tooltip")).toHaveText("As shown on your commercial registration.");
    await page.keyboard.press("Escape");
    await expect(page.getByRole("tooltip")).toHaveCount(0);
    await help.click();
    await expect(page.getByRole("tooltip")).toBeVisible();
    await page.getByLabel("Legal Name", { exact: true }).fill("Riverside Ltd");
    await page.getByLabel("Phone").fill("+44 20 7946 1111");
    await page.getByLabel("WhatsApp").fill("07700 900111");
    await page.getByLabel("WhatsApp").blur();
    await expect(page.getByText("Start with the country code, like +44.")).toBeVisible();
    await page.getByLabel("WhatsApp").fill("+44 7700 900111");
    await page.getByLabel("Website").fill("riverside.example");
    await page.getByRole("button", { name: "Save details" }).click();
    await expect(page.getByRole("link", { name: "+44 20 7946 1111" })).toHaveAttribute(
      "href",
      "tel:+442079461111",
    );
    await expect(page.getByRole("link", { name: "+44 7700 900111" })).toHaveAttribute(
      "href",
      "https://wa.me/447700900111",
    );
    await expect(page.getByRole("link", { name: "riverside.example" })).toBeVisible();
    await expect(page.getByText("Riverside Ltd", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "About the legal name" }).focus();
    await expect(page.getByRole("tooltip")).toBeVisible();
    await page.keyboard.press("Escape");

    await page.getByLabel("Internal note").fill("Prefers calls on Tuesdays.");
    await page.getByRole("button", { name: "Save note" }).click();
    await expect(page.getByRole("status").getByText("Saved.")).toBeVisible();

    const team = page.getByRole("region", { name: "Team" });
    await team.getByRole("combobox", { name: "Add admin…" }).click();
    await page.getByRole("option", { name: "Lina Admin" }).click();
    await expect(team.getByText("Lina Admin")).toBeVisible();
    await team.getByRole("button", { name: "Take ⁨Lina Admin⁩ off the team" }).click();
    await page.getByRole("alertdialog").getByRole("button", { name: "Remove" }).click();
    await expect(team.getByText("No admin yet")).toBeVisible();

    const manager = team.getByRole("region", { name: "Account Manager" });
    await manager.getByRole("combobox", { name: "Add account manager…" }).click();
    await page.getByRole("option", { name: "Sara Account Manager" }).click();
    await expect(page.getByText("⁨Sara Account Manager⁩ added to the team.")).toBeVisible();
    await manager.getByRole("combobox", { name: "Change account manager…" }).click();
    await expect(page.getByText("No one left to add")).toBeVisible();
    await page.keyboard.press("Escape");

    await expectNoViolations(page);
  });

  test("deleting a client must be typed out", async ({ page }, info) => {
    const tag = tagOf(info.project.name);
    const company = `Short Lived ${tag}`;
    await inviteClient(page, company, `gone-${tag}@short-lived.test`);
    await page.getByRole("button", { name: "Delete client" }).click();
    const confirm = page.getByRole("alertdialog", { name: "Delete client" });
    const action = confirm.getByRole("button", { name: "Delete client" });
    await expect(action).toBeDisabled();
    await confirm.getByLabel("Type DELETE to confirm").fill("delete");
    await expect(action).toBeDisabled();
    await confirm.getByLabel("Type DELETE to confirm").fill("DELETE");
    await action.click();
    await expect(page).toHaveURL(agencyUrl("acme", "/clients"));
    await expect(page.getByText(`⁨${company}⁩ was deleted.`)).toBeVisible();
  });

  test("on a phone each client is a card, on a desktop a table row", async ({ page }, info) => {
    await page.goto(agencyUrl("acme", "/clients"));
    const clients = page.getByRole("region", { name: "Clients", exact: true });
    await expect(clients.getByText("Northwind Trading")).toBeVisible();
    if (info.project.name === "phone") {
      await expect(clients.getByRole("table")).toHaveCount(0);
      await expect(clients.getByRole("listitem").first()).toBeVisible();
    } else {
      await expect(clients.getByRole("columnheader", { name: "Created at" })).toBeVisible();
    }
  });
});

test.describe("Clients Management in Arabic", () => {
  test.use({ storageState: sessionFile("beta") });

  test("reads right to left, and the client page is accessible", async ({ page }) => {
    await page.goto(agencyUrl("beta", "/clients"));
    await expect(page.getByRole("heading", { level: 1, name: "إدارة العملاء" })).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    const search = page.getByRole("searchbox");
    await expect(search).toHaveCSS("direction", "rtl");
    await search.fill("client@beta");
    await expect(search).toHaveCSS("direction", "ltr");
    await search.fill("");
    await expectAlignedToInlineStart(
      page.getByRole("region", { name: "العملاء", exact: true }).getByText("client@beta.test"),
    );
    await page.getByRole("link", { name: "عرض مطاعم الواحة" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "ملف العميل" })).toBeVisible();
    const people = page.getByRole("region", { name: "أصحاب القرار" });
    await expect(people).toBeVisible();
    await expect(people.getByRole("combobox", { name: /دمج/ })).toHaveCount(0);
    await people.getByRole("button", { name: /عرض الملف الشخصي.*صاحب مطاعم الواحة/ }).click();
    const profile = page.getByRole("dialog", { name: "صاحب مطاعم الواحة" });
    await expect(profile.getByText("client@beta.test")).toBeVisible();
    await expectNoViolations(page);
    await page.keyboard.press("Escape");
    const team = page.getByRole("region", { name: "الفريق" });
    await expect(
      team.getByRole("region", { name: "مدير الحساب" }).getByText("مديرة الحسابات"),
    ).toBeVisible();
    await expectNoViolations(page);
  });

  test("a waiting sign-up opens in Arabic", async ({ page }) => {
    await page.goto(agencyUrl("beta", "/clients"));
    await page.getByRole("link", { name: "عرض حلويات الواحة" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "طلب تسجيل" })).toBeVisible();
    await expect(page.getByRole("button", { name: "قبول" })).toBeVisible();
    await expectNoViolations(page);
  });
});
