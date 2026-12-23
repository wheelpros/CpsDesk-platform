import { STAFF_ACCESS } from "@cpsdesk/contracts";
import { expectNoViolations } from "../support/accessibility";
import { agencyUrl, sessionFile } from "../support/environment";
import { expect, test, type Page } from "../support/fixtures";
import { choose, findArea, openClaudeAreas, summary } from "./area-picker";
import { mockConnectedApps } from "./connected-apps-mock";

const copy = {
  en: {
    subdomain: "acme",
    director: "Acme Director",
    openMenu: "Open menu",
    title: "My connected apps",
    settingsTitle: "App access",
    disconnectClaude: "Disconnect Claude",
    disconnect: "Disconnect",
    disconnected: /Claude.* disconnected/,
    oneConnection: "1 connection",
    staffAccess: "Staff can connect apps",
    save: "Save",
    saved: "Settings saved",
    projects: "Projects and phases",
    everyone: "Disconnect everyone",
    ended: "2 connections ended",
    empty: "No active connections.",
    actions: "Connection actions",
    person: "Person",
    app: "App",
    noMatch: "No connections match these filters.",
    clear: "Clear filters",
    stale: /Someone changed these settings/,
  },
  ar: {
    subdomain: "beta",
    director: "مدير بيتا",
    openMenu: "فتح القائمة",
    title: "تطبيقاتي المرتبطة",
    settingsTitle: "صلاحيات التطبيقات",
    disconnectClaude: /^قطع اتصال .?Claude/,
    disconnect: "قطع الاتصال",
    disconnected: /تم قطع اتصال .?Claude/,
    oneConnection: "اتصال واحد",
    staffAccess: "يمكن للموظفين ربط التطبيقات",
    save: "حفظ",
    saved: "تم حفظ الإعدادات",
    projects: "المشاريع والمراحل",
    everyone: "قطع اتصال الجميع",
    ended: "تم إنهاء اتصالين",
    empty: "لا توجد اتصالات نشطة.",
    actions: "إجراءات الاتصالات",
    person: "الشخص",
    app: "التطبيق",
    noMatch: "لا توجد اتصالات تطابق عوامل التصفية هذه.",
    clear: "مسح عوامل التصفية",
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

    test("suspension leaves the policy switch and connection count unchanged", async ({ page }) => {
      const sent = await mockConnectedApps(page);
      const status = page.waitForResponse("**/api/settings/connected-apps/registration-status");
      await page.goto(settings);
      await status;
      const claude = page.getByRole("switch", { name: "Claude" });
      await expect(claude).toBeChecked();
      await expectNoViolations(page);
      await expect(claude).toHaveAccessibleDescription(m.oneConnection);
      expect(sent).toEqual([]);
    });

    test("the Director turns staff access off and is warned first", async ({ page }) => {
      const sent = await mockConnectedApps(page);
      await page.goto(settings);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(m.settingsTitle);
      await expectNoViolations(page);

      // Production only allows stylesheets from the site's own origin. Keep Vite's
      // app stylesheet, but drop the inline style injected by Sonner at runtime.
      await page.evaluate(() => {
        for (const style of document.querySelectorAll("style:not([data-vite-dev-id])")) {
          if (style.textContent?.includes("[data-sonner-toaster]")) style.remove();
        }
      });
      const staffAccess = page.getByRole("switch", { name: m.staffAccess });
      await staffAccess.focus();
      await page.keyboard.press("Space");
      await page.getByRole("button", { name: m.save, exact: true }).click();
      const dialog = page.getByRole("alertdialog");
      const confirm = dialog.getByRole("button", { name: m.save });
      await expect(confirm).toBeDisabled();
      await dialog.getByRole("textbox").fill("DISCONNECT");
      await confirm.click();
      const toast = page.locator("[data-sonner-toast]");
      const toaster = page.locator("[data-sonner-toaster]");
      await expect(toaster).toHaveCSS("position", "fixed");
      await expect(toaster).toHaveAttribute("data-y-position", "top");
      await expect(toaster).toHaveAttribute("data-x-position", lang === "ar" ? "left" : "right");
      await expect(toast).toBeInViewport({ ratio: 1 });
      await expect(toast).toHaveAttribute("data-type", "warning");
      await expect(toast).toContainText(m.saved);
      await expect(toast).toContainText(m.ended);
      await expect(page.getByText(m.empty)).toBeVisible();
      expect(sent[0]?.body).toMatchObject({ revision: 1, staffEnabled: false });
    });

    test("the Director opens one area for one app", async ({ page }) => {
      const available = [...STAFF_ACCESS];
      const sent = await mockConnectedApps(page, { available });
      await page.goto(settings);
      await expect(page.getByText(summary(lang, "staff", available.length)).first()).toBeVisible();
      const save = page.getByRole("button", { name: m.save, exact: true });
      await expect(save).toBeDisabled();
      const areas = await openClaudeAreas(page, lang);
      await expect(areas.getByRole("checkbox", { name: m.projects, exact: true })).toHaveCount(0);
      const projects = await findArea(areas, lang, m.projects);
      await expect(projects).not.toBeChecked();
      await expectNoViolations(page);
      await projects.focus();
      await page.keyboard.press("Space");
      await expect(projects).toBeChecked();
      await page.keyboard.press("Escape");
      await expect(areas).toHaveCount(0);
      await expect(page.getByText(summary(lang, "staff", available.length, 1))).toBeVisible();
      await save.click();
      await expect(page.getByText(m.saved)).toBeVisible();
      await expect(page.getByRole("alertdialog")).toHaveCount(0);
      expect(sent).toHaveLength(1);
      const { applications } = sent[0]!.body as { applications: unknown[] };
      expect(applications).toHaveLength(2);
      expect(applications).toContainEqual({ id: "cpsdesk-claude", access: ["projects:read"] });
      expect(applications).toContainEqual({ id: "cpsdesk-chatgpt", access: [] });

      await page.getByRole("switch", { name: "Claude" }).click();
      await expect(page.getByRole("button", { name: choose(lang) })).toHaveCount(0);
    });

    test("filters fit long names and can be cleared after the last match is removed", async ({
      page,
    }) => {
      const personName = "Sara أحمد " + "W".repeat(45);
      const sent = await mockConnectedApps(page, { personName });
      await page.goto(settings);
      const team = page.locator('[aria-labelledby="connected-apps-team"]');
      const header = team.locator('[data-slot="card-header"]');
      const person = header.getByRole("combobox", { name: m.person });
      const app = header.getByRole("combobox", { name: m.app });
      await expect(person).toBeVisible();
      await expect(app).toBeVisible();
      if ((page.viewportSize()?.width ?? 0) > 768) {
        const center = (el: Element) => {
          const { top, height } = el.getBoundingClientRect();
          return Math.round(top + height / 2);
        };
        const title = await header.getByRole("heading").evaluate(center);
        expect(await person.evaluate(center)).toBe(title);
        expect(await app.evaluate(center)).toBe(title);
      }
      await person.click();
      await page.getByRole("option", { name: /Sara/ }).click();
      await app.click();
      await page.getByRole("option", { name: /Claude/ }).click();
      const row = team.getByRole("listitem");
      await expect(row).toHaveCount(1);
      await expect(row).toContainText("Claude");
      const actions = header.getByRole("button", { name: m.actions });
      await actions.press("Enter");
      const menu = page.getByRole("menu");
      await expect(menu.getByRole("menuitem", { name: /Sara/ })).toBeVisible();
      await expect(menu.getByRole("menuitem", { name: /Claude/ })).toBeVisible();
      expect(await menu.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
      await page.keyboard.press("Escape");
      await expect(actions).toBeFocused();
      expect(await team.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
      await row.getByRole("button").click();
      const dialog = page.getByRole("alertdialog");
      await expect(dialog).toBeVisible();
      expect(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
      await dialog.getByRole("button", { name: m.disconnect, exact: true }).click();
      await expect(team.getByText(m.noMatch)).toBeVisible();
      await team.getByRole("button", { name: m.clear }).press("Enter");
      await expect(row).toContainText("ChatGPT");
      expect(sent.map((call) => call.method)).toEqual(["DELETE"]);
    });

    test("disconnecting everyone needs the word typed", async ({ page }) => {
      const sent = await mockConnectedApps(page);
      await page.goto(settings);
      await page.getByRole("button", { name: m.actions }).click();
      await page.getByRole("menuitem", { name: m.everyone }).click();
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
  ["fr", "Accès des applications"],
  ["de", "App-Zugriff"],
  ["es", "Acceso de aplicaciones"],
  ["it", "Accesso delle app"],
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
  test("shows only connection counts for active and unused registrations", async ({ page }) => {
    await mockConnectedApps(page);
    await page.route("**/api/settings/connected-apps/registration-status", (route) =>
      route.fulfill({
        json: {
          enabled: true,
          applications: [
            { applicationId: "cpsdesk-chatgpt", status: "active" },
            { applicationId: "cpsdesk-claude", status: "unregistered" },
          ],
        },
      }),
    );
    const status = page.waitForResponse("**/api/settings/connected-apps/registration-status");
    await page.goto(agencyUrl("acme", "/settings/connected-apps"));
    await status;
    for (const name of ["ChatGPT", "Claude"]) {
      await expect(page.getByRole("switch", { name })).toHaveAccessibleDescription("1 connection");
    }
  });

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
