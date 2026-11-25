import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "./support/fixtures";
import { agencyUrl, DEMO_PASSWORD } from "./support/environment";

async function signInAsClient(page: Page, subdomain: string, email: string, landing: string) {
  await page.goto(agencyUrl(subdomain, "/sign-in"));
  await page.locator("input[type=email]").fill(email);
  await page.locator("input[type=password]").fill(DEMO_PASSWORD);
  await page.locator("button[type=submit]").click();
  await expect(page.getByRole("heading", { level: 1, name: landing })).toBeVisible();
}

async function expectNoViolations(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(results.violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
}

/** Toasts sit at the top, on the side a line of text ends. */
async function expectToastAt(page: Page, side: "left" | "right") {
  const toaster = page.locator("[data-sonner-toaster]");
  await expect(toaster).toHaveAttribute("data-y-position", "top");
  await expect(toaster).toHaveAttribute("data-x-position", side);
  // axe would otherwise measure the toast's colours halfway through its fade-in.
  await toaster.evaluate((el) =>
    Promise.all(el.getAnimations({ subtree: true }).map((animation) => animation.finished)),
  );
}

/** A tiny PNG, made in the page so no file has to live in the repo. */
async function pngFile(page: Page): Promise<{ name: string; mimeType: string; buffer: Buffer }> {
  const base64 = await page.evaluate(() => {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 64;
    const context = canvas.getContext("2d")!;
    context.fillStyle = "#336699";
    context.fillRect(0, 0, 64, 64);
    return canvas.toDataURL("image/png").split(",")[1]!;
  });
  return { name: "me.png", mimeType: "image/png", buffer: Buffer.from(base64, "base64") };
}

test.describe("a client's owner, in English", () => {
  test.beforeEach(async ({ page }) => {
    await signInAsClient(page, "acme", "client@acme.test", "Dashboard");
    await page.goto(agencyUrl("acme", "/profile"));
    await expect(page.getByRole("heading", { level: 1, name: "Profile & Settings" })).toBeVisible();
  });

  test("changes their details and the company's, but not the email or company name", async ({
    page,
  }) => {
    await expect(page.getByLabel("Email", { exact: true })).toHaveAttribute("readonly", "");
    await expect(page.getByLabel("Company name")).toHaveAttribute("readonly", "");
    await page.getByLabel("Phone").fill("+44 20 7946 0001");
    await page.getByLabel("Description").fill("Office supplies for small businesses.");
    await page.getByRole("button", { name: "Save changes" }).click();
    await expect(page.getByText("Changes saved.")).toBeVisible();
    await expectToastAt(page, "right");
    await expectNoViolations(page);
  });

  test("picks a photo, can undo it, then saves one", async ({ page }) => {
    const file = await pngFile(page);
    await page.locator("input[type=file]").setInputFiles(file);
    await page.getByRole("button", { name: "Undo" }).click();
    await expect(page.getByRole("button", { name: "Change photo" })).toBeVisible();
    await page.locator("input[type=file]").setInputFiles(file);
    await page.getByRole("button", { name: "Save photo" }).click();
    await expect(page.getByText("Photo saved.")).toBeVisible();
    await expect(page.getByRole("button", { name: "Remove photo" })).toBeVisible();
  });

  test("invites a teammate, and can revoke the invite", async ({ page }, info) => {
    const email = `leo-${info.project.name}-${Date.now().toString(36)}@northwind.test`;
    const team = page.getByRole("region", { name: "Team" });
    await team.getByRole("button", { name: "Invite teammate" }).click();
    const dialog = page.getByRole("dialog", { name: "Invite a teammate" });
    await dialog.getByLabel("Their work email").fill(email);
    await dialog.getByRole("button", { name: "Send invite" }).click();
    await expect(page.getByText(`Invite sent to ⁨${email}⁩.`)).toBeVisible();
    await team.getByRole("button", { name: `Revoke the invite to ${email}` }).click();
    await expect(page.getByText("Invite revoked.")).toBeVisible();
    await expect(team.getByText(email)).toHaveCount(0);
  });
});

test.describe("a client's teammate", () => {
  test("sees the team but can't change it or the company", async ({ page }) => {
    await signInAsClient(page, "acme", "teammate@acme.test", "Dashboard");
    await page.goto(agencyUrl("acme", "/profile"));
    await expect(page.getByText("Only the account owner can change these.")).toBeVisible();
    await expect(page.getByLabel("Description")).toHaveAttribute("readonly", "");
    const team = page.getByRole("region", { name: "Team" });
    await expect(team.getByText("Northwind Owner")).toBeVisible();
    await expect(team.getByRole("button", { name: "Invite teammate" })).toHaveCount(0);
  });
});

test.describe("a client's owner, in Arabic", () => {
  test("reads right to left and meets WCAG 2.1 AA", async ({ page }) => {
    await signInAsClient(page, "beta", "client@beta.test", "لوحة التحكم");
    await page.goto(agencyUrl("beta", "/profile"));
    await expect(
      page.getByRole("heading", { level: 1, name: "الملف الشخصي والإعدادات" }),
    ).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(page.getByRole("region", { name: "الفريق" })).toBeVisible();
    await page.getByRole("button", { name: "حفظ التغييرات" }).click();
    await expect(page.getByText("تم حفظ التغييرات.")).toBeVisible();
    await expectToastAt(page, "left");
    await expectNoViolations(page);
  });
});
