import { expectNoViolations } from "../support/accessibility";
import { agencyUrl, sessionFile } from "../support/environment";
import { expect, test, type Page } from "../support/fixtures";
import { mockConnectedApps } from "./connected-apps-mock";

const copy = {
  en: {
    subdomain: "acme",
    director: "Acme Director",
    openMenu: "Open menu",
    title: "Connected apps",
    disconnectClaude: "Disconnect Claude",
    disconnect: "Disconnect",
    disconnected: /Claude.* disconnected/,
    suspended: "Automatic registration is suspended.",
    staffAccess: "Staff can connect apps",
    save: "Save",
    saved: "Settings saved",
    everyone: "Disconnect everyone",
    ended: "2 connections ended",
    empty: "No active connections.",
    stale: /Someone changed these settings/,
  },
  ar: {
    subdomain: "beta",
    director: "مدير بيتا",
    openMenu: "فتح القائمة",
    title: "التطبيقات المرتبطة",
    disconnectClaude: /^قطع اتصال .?Claude/,
    disconnect: "قطع الاتصال",
    disconnected: /تم قطع اتصال .?Claude/,
    suspended: "التسجيل التلقائي معلّق.",
    staffAccess: "يمكن للموظفين ربط التطبيقات",
    save: "حفظ",
    saved: "تم حفظ الإعدادات",
    everyone: "قطع اتصال الجميع",
    ended: "تم إنهاء اتصالين",
    empty: "لا توجد اتصالات نشطة.",
    stale: /غيّر شخص آخر هذه الإعدادات/,
  },
} as const;

async function openAccountMenu(page: Page, name: string) {
  await page.getByRole("button", { name }).click();
  await expect(page.getByRole("menu")).toBeVisible();
}

for (const lang of ["en", "ar"] as const) {
  const m = copy[lang];
  const settings = agencyUrl(m.subdomain, "/settings/connected-apps");

  test.describe(`Connected apps, ${lang}`, () => {
    test.use({ locale: lang, storageState: sessionFile(m.subdomain) });

    test("a person disconnects their own app from the account menu", async ({ page }) => {
      const sent = await mockConnectedApps(page);
      await page.goto(agencyUrl(m.subdomain));
      await openAccountMenu(page, m.director);
      await page.getByRole("menuitem", { name: m.title }).click();
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(m.title);
      await expect(page.getByText("whoami", { exact: true })).toBeVisible();
      await expectNoViolations(page);

      await page.getByRole("button", { name: m.disconnectClaude }).click();
      const dialog = page.getByRole("alertdialog");
      await expectNoViolations(page);
      await dialog.getByRole("button", { name: m.disconnect, exact: true }).click();
      await expect(page.getByText(m.disconnected)).toBeVisible();
      const connections = page.getByRole("region", { name: m.title, exact: true });
      await expect(connections.getByRole("listitem")).toHaveCount(1);
      await expect(connections.getByRole("listitem")).toContainText("ChatGPT");
      await expect(connections.getByRole("listitem")).not.toContainText("Claude");
      expect(sent.map((call) => call.method)).toEqual(["DELETE"]);
    });

    test("the Director sees suspension separately from the policy switch", async ({ page }) => {
      const sent = await mockConnectedApps(page);
      await page.goto(settings);
      const claude = page.getByRole("switch", { name: "Claude" });
      await expect(claude).toBeChecked();
      await expect(claude).toHaveAccessibleDescription(new RegExp(m.suspended));
      await expect(page.getByText(m.suspended, { exact: false })).toBeVisible();
      await expectNoViolations(page);
      expect(sent).toEqual([]);
    });

    test("the Director turns staff access off and is warned first", async ({ page }) => {
      const sent = await mockConnectedApps(page);
      await page.goto(settings);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(m.title);
      await expectNoViolations(page);

      const staffAccess = page.getByRole("switch", { name: m.staffAccess });
      await staffAccess.focus();
      await page.keyboard.press("Space");
      await page.getByRole("button", { name: m.save, exact: true }).click();
      const dialog = page.getByRole("alertdialog");
      const confirm = dialog.getByRole("button", { name: m.save });
      await expect(confirm).toBeDisabled();
      await dialog.getByRole("textbox").fill("DISCONNECT");
      await confirm.click();
      await expect(page.getByText(m.saved)).toBeVisible();
      await expect(page.getByText(m.empty)).toBeVisible();
      expect(sent[0]?.body).toMatchObject({ revision: 1, staffEnabled: false });
    });

    test("disconnecting everyone needs the word typed", async ({ page }) => {
      const sent = await mockConnectedApps(page);
      await page.goto(settings);
      await page.getByRole("button", { name: m.everyone }).click();
      const dialog = page.getByRole("alertdialog");
      const confirm = dialog.getByRole("button", { name: m.disconnect, exact: true });
      await expect(confirm).toBeDisabled();
      await expectNoViolations(page);
      await dialog.getByRole("textbox").fill("DISCONNECT");
      await confirm.click();
      await expect(page.getByText(m.ended)).toBeVisible();
      expect(sent[0]?.body).toEqual({ target: "everyone", revision: 1 });
    });

    test("says so when someone else changed the settings first", async ({ page }) => {
      await mockConnectedApps(page, { stale: true, empty: true });
      await page.goto(settings);
      await page.getByRole("switch", { name: "Claude" }).click();
      await page.getByRole("button", { name: m.save, exact: true }).click();
      await page.getByRole("alertdialog").getByRole("button", { name: m.save }).click();
      await expect(page.getByText(m.stale)).toBeVisible();
      await expect(page.getByRole("switch", { name: "Claude" })).toBeChecked();
    });

    test("stays out of sight where the pilot isn't running", async ({ page }) => {
      await page.goto(agencyUrl(m.subdomain));
      await openAccountMenu(page, m.director);
      await expect(page.getByRole("menuitem", { name: m.title })).toHaveCount(0);
      await page.goto(settings);
      await expect(page.getByRole("alert")).toBeVisible();
      await expect(page.getByRole("switch")).toHaveCount(0);
    });
  });
}

// The other four languages: the screen reads in them, and holds up in dark.
for (const [lang, title] of [
  ["fr", "Applications connectées"],
  ["de", "Verbundene Apps"],
  ["es", "Aplicaciones conectadas"],
  ["it", "App collegate"],
] as const) {
  test.describe(`Connected apps, ${lang}`, () => {
    test.use({ locale: lang, colorScheme: "dark", storageState: sessionFile("acme") });

    test("shows the Director's screen in the dark theme", async ({ page }) => {
      await mockConnectedApps(page);
      await page.goto(agencyUrl("acme", "/settings/connected-apps"));
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(title);
      await expect(page.getByRole("listitem").filter({ hasText: "Claude" })).toBeVisible();
      await expectNoViolations(page);
    });
  });
}

test.describe("Registration status recovery", () => {
  test.use({ locale: "en", storageState: sessionFile("acme") });
  test("retries a failed read without changing policy or losing unsaved choices", async ({
    page,
  }) => {
    const sent = await mockConnectedApps(page);
    let reads = 0;
    await page.route("**/api/settings/connected-apps/registration-status", (route) => {
      if (++reads === 1)
        return route.fulfill({
          status: 503,
          json: { error: { code: "unavailable", message: "Unavailable" } },
        });
      return route.fulfill({
        json: {
          enabled: false,
          applications: [
            { applicationId: "cpsdesk-chatgpt", status: "active" },
            { applicationId: "cpsdesk-claude", status: "revoked" },
          ],
        },
      });
    });
    await page.goto(agencyUrl("acme", "/settings/connected-apps"));
    await expect(page.getByText(/Couldn’t load registration status/)).toBeVisible();
    const chat = page.getByRole("switch", { name: "ChatGPT" });
    await chat.click();
    const retry = page.getByRole("button", { name: "Retry status check" });
    await retry.focus();
    await retry.press("Enter");
    await expect(chat).toHaveAccessibleDescription(/Automatic setup is off/);
    await expect(page.getByRole("switch", { name: "Claude" })).toHaveAccessibleDescription(
      /registration was revoked/,
    );
    await expect(chat).not.toBeChecked();
    expect(sent).toEqual([]);
  });
});
