import ar from "../src/locales/ar/index";
import { expect, test } from "./support/fixtures";
import { expectNoViolations } from "./support/accessibility";
import { pngFile, signInAsClient, widthOf } from "./support/client-pages";
import { agencyUrl } from "./support/environment";
import { expectHelpInside } from "./support/field-help";

/*
 * The desktop and phone runs share one company, so nothing here renames it or
 * leaves it without a logo; the API tests cover both.
 */

test.describe("a company's owner, in Settings", () => {
  test.beforeEach(async ({ page }) => {
    await signInAsClient(page, "acme", "client@acme.test", "Dashboard");
    await page.goto(agencyUrl("acme", "/settings"));
    await expect(page.getByRole("heading", { level: 1, name: "Settings" })).toBeVisible();
    await expect(page.getByLabel("Company name")).toHaveValue("Northwind Trading");
  });

  test("changes the company's description, across the full width", async ({ page }) => {
    await expectNoViolations(page);
    expect(await widthOf(page)).toEqual({ unused: 0, overflow: 0 });
    await page.getByLabel("Legal Name", { exact: true }).fill("Northwind Holdings Ltd");
    await page.getByLabel("Phone").fill("+44 20 7946 0005");
    await page.getByLabel("WhatsApp").fill("+44 7700 900005");
    await page.getByLabel("Description").fill(`Office supplies since ${Date.now()}.`);
    await page.getByRole("button", { name: "Save changes" }).click();
    await expect(page.getByText("Changes saved.")).toBeVisible();
    await expect(page.getByText("You have unsaved changes")).toHaveCount(0);
    await page.reload();
    await expect(page.getByLabel("Legal Name", { exact: true })).toHaveValue(
      "Northwind Holdings Ltd",
    );
    await expect(page.getByLabel("Phone")).toHaveValue("+44 20 7946 0005");
    await expect(page.getByLabel("WhatsApp")).toHaveValue("+44 7700 900005");
    await expect(page.getByLabel("Description")).toHaveValue(/^Office supplies since \d+\.$/);
  });

  test("keeps typed text while on Team, and goes back to a field to fix", async ({ page }) => {
    const name = page.getByLabel("Company name");
    await name.fill("");
    await page.getByRole("tab", { name: "Team" }).click();
    await expect(page).toHaveURL(/\/settings\?tab=team$/);
    await page.getByRole("button", { name: "Save changes" }).click();
    await expect(page.getByText("Enter the company name.")).toBeVisible();
    await expect(name).toBeVisible();
    await expectNoViolations(page);
    await page.getByRole("button", { name: "Undo" }).click();
    await expect(name).toHaveValue("Northwind Trading");
  });

  test("changes the logo on the logo itself, and can take back a removal", async ({ page }) => {
    const logo = page.getByRole("main").locator("[data-slot=image-field] img");
    await page.locator("input[type=file]").setInputFiles(await pngFile(page));
    await expect(logo).toHaveAttribute("src", /^data:image\/png/);
    await page.getByRole("button", { name: "Save changes" }).click();
    await expect(page.getByText("Changes saved.")).toBeVisible();
    await expect(logo).toHaveAttribute("src", /^\/api\/companies\//);
    await expectNoViolations(page);

    await page.getByRole("button", { name: "Remove logo" }).click();
    await expect(page.getByRole("button", { name: "Add logo" })).toBeFocused();
    await page.getByRole("button", { name: "Undo" }).click();
    await expect(page.getByRole("button", { name: "Change logo" })).toBeVisible();
  });

  test("invites a teammate, and can revoke the invite", async ({ page }, info) => {
    const email = `leo-${info.project.name}-${Date.now().toString(36)}@northwind.test`;
    await page.getByRole("tab", { name: "Team" }).click();
    await expect(page.getByRole("region", { name: "People" })).toContainText("Northwind Owner");
    await page.getByRole("button", { name: "Invite teammate" }).click();
    const dialog = page.getByRole("dialog", { name: "Invite a teammate" });
    await dialog.getByLabel("Their work email").fill(email);
    await expectHelpInside(dialog.getByLabel("Role"), "Such as Marketing manager (optional)");
    await dialog.getByLabel("Role").fill("Head of design");
    await expectNoViolations(page);
    await dialog.getByRole("button", { name: "Send invite" }).click();
    await expect(page.getByText(`Invite sent to ⁨${email}⁩.`)).toBeVisible();
    await expect(dialog).toHaveCount(0);
    await expect(page.getByRole("region", { name: "Pending invites" })).toContainText(
      "Head of design",
    );
    await expectNoViolations(page);
    await page.getByRole("button", { name: `Revoke the invite to ${email}` }).click();
    await expect(page.getByText("Invite revoked.")).toBeVisible();
    await expect(page.getByRole("main").getByText(email)).toHaveCount(0);
  });

  test("never reaches the agency's own settings", async ({ page }) => {
    await page.goto(agencyUrl("acme", "/settings/branding"));
    await expect(page).toHaveURL(agencyUrl("acme", "/settings"));
    await expect(page.getByLabel("Company name")).toBeVisible();
  });
});

test("a teammate has no Settings", async ({ page }) => {
  await signInAsClient(page, "acme", "teammate@acme.test", "Dashboard");
  await page.goto(agencyUrl("acme", "/settings"));
  await expect(page).toHaveURL(agencyUrl("acme", "/"));
  await expect(page.getByRole("heading", { level: 1, name: "Dashboard" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Settings" })).toHaveCount(0);
});

test("a company's Settings in Arabic read right to left", async ({ page }) => {
  await signInAsClient(page, "beta", "client@beta.test", "لوحة التحكم");
  await page.goto(agencyUrl("beta", "/settings"));
  await expect(page.getByRole("heading", { level: 1, name: "الإعدادات" })).toBeVisible();
  await expect(page.getByRole("region", { name: "بيانات الشركة" })).toBeVisible();
  await page.getByLabel(ar.clientProfile.details.whatsapp).fill("");
  await expectHelpInside(
    page.getByLabel(ar.clientProfile.details.whatsapp),
    ar.clientProfile.edit.whatsappHint,
  );
  await page.getByRole("button", { name: "توضيح الاسم القانوني" }).click();
  await expect(page.getByRole("tooltip")).toHaveText("كما يظهر في السجل التجاري للشركة.");
  await page.keyboard.press("Escape");
  await expectNoViolations(page);
  await page.getByRole("tab", { name: "الفريق" }).click();
  await expect(page.getByRole("region", { name: "الأشخاص" })).toBeVisible();
  await expectNoViolations(page);
  expect(await widthOf(page)).toEqual({ unused: 0, overflow: 0 });
});
