import { expect, test, type Page } from "./support/fixtures";
import { expectNoViolations } from "./support/accessibility";
import { agencyUrl, DEMO_PASSWORD, sessionFile } from "./support/environment";

async function signInAsClient(page: Page, subdomain: string, email: string, landing: string) {
  await page.goto(agencyUrl(subdomain, "/sign-in"));
  await page.locator("input[type=email]").fill(email);
  await page.locator("input[type=password]").fill(DEMO_PASSWORD);
  await page.locator("button[type=submit]").click();
  await expect(page.getByRole("heading", { level: 1, name: landing })).toBeVisible();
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

/** A number not used before, so there is always a change to save. */
const phoneNow = () => `+44 ${Date.now()}`;

test.describe("a client's owner, in English", () => {
  test.beforeEach(async ({ page }) => {
    await signInAsClient(page, "acme", "client@acme.test", "Dashboard");
    await page.goto(agencyUrl("acme", "/profile"));
    await expect(page.getByRole("heading", { level: 1, name: "Profile & Settings" })).toBeVisible();
  });

  test("changes their details, but not the email", async ({ page }) => {
    await expect(page.getByLabel("Email", { exact: true })).toHaveCount(0);
    const save = page.getByRole("button", { name: "Save changes" });
    await expect(save).toHaveCount(0);
    await page.getByLabel("Phone").fill(phoneNow());
    await save.click();
    await expect(page.getByText("Changes saved.")).toBeVisible();
    await expect(save).toHaveCount(0);
    await expectToastAt(page, "right");
    await expectNoViolations(page);
  });

  test("changes the company's details, but not its name", async ({ page }) => {
    await page.getByRole("tab", { name: "Company" }).click();
    await expect(page.getByLabel("Company name")).toHaveCount(0);
    const save = page.getByRole("button", { name: "Save changes" });
    const description = `Office supplies, ${phoneNow()}.`;
    await page.getByLabel("Description").fill(description);
    await save.click();
    await expect(save).toHaveCount(0);
    await page.reload();
    await expect(page.getByLabel("Description")).toHaveValue(description);
    await expectNoViolations(page);
  });

  test("undoes a change, and keeps one while looking at another tab", async ({ page }) => {
    const name = page.getByLabel("Full name");
    const saved = await name.inputValue();
    await name.fill("Someone Else");
    await page.getByRole("tab", { name: "Team" }).click();
    await page.getByRole("tab", { name: "Your details" }).click();
    await expect(name).toHaveValue("Someone Else");
    await page.getByRole("button", { name: "Undo" }).click();
    await expect(name).toHaveValue(saved);
    await expect(page.getByRole("button", { name: "Save changes" })).toHaveCount(0);
  });

  test("is told when the current password is wrong, and stays signed in", async ({ page }) => {
    await page.getByRole("button", { name: "Change password" }).click();
    const dialog = page.getByRole("dialog", { name: "Change password" });
    await expectNoViolations(page);
    await dialog.getByLabel("Current password").fill("not-the-password");
    await dialog.getByLabel("New password").fill("a-much-longer-password");
    await dialog.getByLabel("Confirm password").fill("a-much-longer-password");
    await dialog.getByRole("button", { name: "Change password" }).click();
    await expect(dialog.getByText("That isn't your current password.")).toBeVisible();
    await dialog.getByRole("button", { name: "Cancel" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Profile & Settings" })).toBeVisible();
  });

  test("picks a photo, can undo it, then saves one", async ({ page }) => {
    const file = await pngFile(page);
    await page.locator("input[type=file]").setInputFiles(file);
    // A data: address: the live site's policy refuses blob: images.
    await expect(page.getByRole("main").locator('img[src^="data:image/png"]')).toBeVisible();
    await page.getByRole("button", { name: "Undo" }).click();
    await expect(page.getByRole("button", { name: "Change photo" })).toBeVisible();
    await page.locator("input[type=file]").setInputFiles(file);
    await page.getByRole("button", { name: "Save photo" }).click();
    await expect(page.getByText("Photo saved.")).toBeVisible();
    await expect(page.getByRole("button", { name: "Remove photo" })).toBeVisible();
  });

  test("invites a teammate, and can revoke the invite", async ({ page }, info) => {
    const email = `leo-${info.project.name}-${Date.now().toString(36)}@northwind.test`;
    await page.getByRole("tab", { name: "Team" }).click();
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
    await page.goto(agencyUrl("acme", "/profile?tab=company"));
    await expect(page.getByText("Only the account owner can change these.")).toBeVisible();
    await expect(page.getByLabel("Description")).toHaveCount(0);
    await page.getByRole("tab", { name: "Team" }).click();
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
    await page.getByRole("tab", { name: "الفريق" }).click();
    await expect(page.getByRole("region", { name: "الفريق" })).toBeVisible();
    await expectNoViolations(page);
    await page.getByRole("tab", { name: "بياناتك" }).click();
    await page.locator("input[type=tel]").first().fill(phoneNow());
    await page.getByRole("button", { name: "حفظ التغييرات" }).click();
    await expect(page.getByText("تم حفظ التغييرات.")).toBeVisible();
    await expectToastAt(page, "left");
    await expectNoViolations(page);
  });
});

for (const { subdomain, title, details, password } of [
  { subdomain: "acme", title: "Profile & Settings", details: "Your details", password: "Password" },
  {
    subdomain: "beta",
    title: "الملف الشخصي والإعدادات",
    details: "بياناتك",
    password: "كلمة المرور",
  },
]) {
  test.describe(`staff at ${subdomain}`, () => {
    test.use({ storageState: sessionFile(subdomain) });
    test("get one page across the full width", async ({ page }) => {
      await page.goto(agencyUrl(subdomain, "/profile"));
      await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
      await expect(page.getByRole("region", { name: details })).toBeVisible();
      await expect(page.getByRole("region", { name: password })).toBeVisible();
      await expect(page.getByRole("tab")).toHaveCount(0);
      await expectNoViolations(page);
      const fills = await page.getByRole("main").evaluate((main) => {
        const style = getComputedStyle(main);
        const room =
          main.clientWidth -
          parseFloat(style.paddingInlineStart) -
          parseFloat(style.paddingInlineEnd);
        const content = main.querySelector("section")!.getBoundingClientRect().width;
        return {
          unused: Math.round(room - content),
          overflow: main.scrollWidth - main.clientWidth,
        };
      });
      expect(fills).toEqual({ unused: 0, overflow: 0 });
    });
  });
}
