import { expect, test } from "./support/fixtures";
import { expectNoViolations } from "./support/accessibility";
import { expectToastAt, pngFile, signInAsClient, widthOf } from "./support/client-pages";
import { agencyUrl, sessionFile } from "./support/environment";

test.describe("a client's own profile, in English", () => {
  test.beforeEach(async ({ page }) => {
    await signInAsClient(page, "acme", "client@acme.test", "Dashboard");
    await page.goto(agencyUrl("acme", "/profile"));
    await expect(page.getByRole("heading", { level: 1, name: "Profile" })).toBeVisible();
  });

  test("holds personal details only, and never lets the email change", async ({ page }) => {
    await expect(page.getByRole("tab")).toHaveCount(0);
    await expect(page.getByLabel("Company name")).toHaveCount(0);
    await expect(page.getByLabel("Email", { exact: true })).toHaveCount(0);
    const save = page.getByRole("button", { name: "Save changes" });
    await expect(save).toHaveCount(0);
    const role = `Head of buying ${Date.now()}`;
    await page.getByLabel("Role").fill(role);
    await expect(page.locator("input[type=tel]")).toHaveCount(0);
    await expect(page.getByText("You have unsaved changes")).toBeVisible();
    await expectNoViolations(page);
    await save.click();
    await expect(page.getByText("Changes saved.")).toBeVisible();
    await expect(save).toHaveCount(0);
    await expect(page.getByRole("main").getByText(role)).toBeVisible();
    await expectToastAt(page, "right");
    await expectNoViolations(page);
  });

  test("undoes a change", async ({ page }) => {
    const name = page.getByLabel("Full name");
    const saved = await name.inputValue();
    await name.fill("Someone Else");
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
    await expect(page.getByRole("heading", { level: 1, name: "Profile" })).toBeVisible();
  });

  test("lists where they are signed in, and signs another device out", async ({
    page,
    browser,
  }) => {
    const elsewhere = await browser.newContext({
      userAgent: "Mozilla/5.0 (X11; Linux x86_64; rv:133.0) Gecko/20100101 Firefox/133.0",
    });
    const other = await elsewhere.newPage();
    await signInAsClient(other, "acme", "client@acme.test", "Dashboard");
    await page.reload();
    const devices = page.getByRole("region", { name: "Signed-in devices" });
    await expect(devices.getByText("This device")).toBeVisible();
    await expectNoViolations(page);
    await devices
      .getByRole("button", { name: /Sign out .*Firefox on Linux/ })
      .first()
      .click();
    const confirm = page.getByRole("alertdialog");
    await confirm.getByRole("button", { name: "Sign out" }).click();
    await expect(page.getByText(/^Signed out .*Firefox on Linux/)).toBeVisible();
    await other.reload();
    await expect(other.getByRole("button", { name: "Log In" })).toBeVisible();
    await elsewhere.close();
  });

  test("changes the photo on the photo itself, and can take back a removal", async ({ page }) => {
    const file = await pngFile(page);
    const photo = page.getByRole("main").locator("[data-slot=image-field] img");
    await page.locator("input[type=file]").setInputFiles(file);
    // A data: address: the live site's policy refuses blob: images.
    await expect(photo).toHaveAttribute("src", /^data:image\/png/);
    await page.getByRole("button", { name: "Save changes" }).click();
    await expect(page.getByText("Changes saved.")).toBeVisible();
    await expect(photo).toHaveAttribute("src", /^\/api\/people\//);

    await page.getByRole("button", { name: "Remove photo" }).click();
    await expect(page.getByRole("button", { name: "Add photo" })).toBeFocused();
    await page.getByRole("button", { name: "Undo" }).click();
    await expect(page.getByRole("button", { name: "Change photo" })).toBeVisible();
  });

  test("refuses a file that isn't a picture before sending it", async ({ page }) => {
    const text = { name: "cv.txt", mimeType: "text/plain", buffer: Buffer.from("hello") };
    await page.locator("input[type=file]").setInputFiles(text);
    await expect(page.getByText("Use a JPG, PNG or WEBP image.")).toBeVisible();
    await expect(page.getByRole("button", { name: "Save changes" })).toHaveCount(0);
  });
});

test("a client's profile in Arabic reads right to left", async ({ page }) => {
  await signInAsClient(page, "beta", "client@beta.test", "لوحة التحكم");
  await page.goto(agencyUrl("beta", "/profile"));
  await expect(page.getByRole("heading", { level: 1, name: "الملف الشخصي" })).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.locator("input[type=tel]")).toHaveCount(0);
  await page.locator("input[autocomplete=organization-title]").fill(`مدير المشتريات ${Date.now()}`);
  await page.getByRole("button", { name: "حفظ التغييرات" }).click();
  await expect(page.getByText("تم حفظ التغييرات.")).toBeVisible();
  await expectToastAt(page, "left");
  await expectNoViolations(page);
});

for (const { subdomain, title, details, security } of [
  {
    subdomain: "acme",
    title: "Profile",
    details: "Personal details",
    security: "Sign-in and security",
  },
  {
    subdomain: "beta",
    title: "الملف الشخصي",
    details: "البيانات الشخصية",
    security: "الدخول والأمان",
  },
]) {
  test.describe(`staff at ${subdomain}`, () => {
    test.use({ storageState: sessionFile(subdomain) });
    test("get one page across the full width", async ({ page }) => {
      await page.goto(agencyUrl(subdomain, "/profile"));
      await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
      await expect(page.getByRole("region", { name: details })).toBeVisible();
      await expect(page.getByRole("region", { name: security })).toBeVisible();
      await expect(page.locator("input[autocomplete=organization-title]")).toHaveCount(0);
      await expect(page.locator("input[type=tel]")).toHaveCount(0);
      await expect(page.getByRole("tab")).toHaveCount(0);
      await expectNoViolations(page);
      expect(await widthOf(page)).toEqual({ unused: 0, overflow: 0 });
    });
  });
}
