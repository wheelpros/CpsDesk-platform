import { expect, test, type Page } from "./support/fixtures";
import { expectNoViolations } from "./support/accessibility";
import { agencyUrl, DEMO_PASSWORD, sessionFile } from "./support/environment";
import { expectNoSideScroll } from "./support/forms";
import ar from "../src/locales/ar/index";
import en from "../src/locales/en/index";

async function signInAs(page: Page, subdomain: string, email: string, heading: string) {
  await page.goto(agencyUrl(subdomain, "/sign-in"));
  await page.locator("input[type=email]").fill(email);
  await page.locator("input[type=password]").fill(DEMO_PASSWORD);
  await page.locator("button[type=submit]").click();
  await expect(page.getByRole("heading", { level: 1, name: heading })).toBeVisible();
}

/** What each language shows, and the seeded people and phases it shows them about. */
const LANGUAGES = [
  {
    name: "English",
    subdomain: "acme",
    t: {
      dashboard: "Dashboard",
      mine: "My tasks",
      team: "Team tasks",
      teamSubtitle: "All the agency's tasks.",
      figures: "Task figures",
      byStatus: "Tasks by status",
      status: "Status",
      statuses: ["To do", "In progress", "Done"],
      yourPart: en.workInputs.yourPart,
      saveChanges: en.workForm.saveChanges,
      person: "Filter the team's tasks by person",
      day: "Day",
      week: "Week",
      month: "Month",
      previousMonth: "Previous month",
      clientSubtitle: "Your project updates by day.",
      schedule: "Daily Schedule",
      open: "Open the update",
      hasUpdates: /\d+ items?$/,
    },
    seed: {
      directorPhase: "Build and content entry",
      person: /Omar Super Admin/,
      personsPhase: "Discovery workshop",
      notPersons: "Build and content entry",
      manager: "super-admin@acme.test",
      client: "client@acme.test",
    },
  },
  {
    name: "Arabic",
    subdomain: "beta",
    t: {
      dashboard: "لوحة التحكم",
      mine: "مهامي",
      team: "مهام الفريق",
      teamSubtitle: "كل مهام الشركة.",
      figures: "أرقام المهام",
      byStatus: "المهام حسب الحالة",
      status: "الحالة",
      statuses: ["للتنفيذ", "قيد التنفيذ", "مكتملة"],
      yourPart: ar.workInputs.yourPart,
      saveChanges: ar.workForm.saveChanges,
      person: "تصفية مهام الفريق حسب الشخص",
      day: "يوم",
      week: "أسبوع",
      month: "شهر",
      previousMonth: "الشهر السابق",
      clientSubtitle: "تحديثات مشاريعك يوماً بيوم.",
      schedule: "الجدول اليومي",
      open: "فتح التحديث",
      hasUpdates: /(\d+ عن|عنصر واحد|عنصران)/,
    },
    seed: {
      directorPhase: "تصميم الصفحة الرئيسية",
      person: /مديرة الحسابات/,
      personsPhase: "ورشة التخطيط",
      notPersons: "مسودة خطة الإطلاق",
      manager: "super-admin@beta.test",
      client: "client@beta.test",
    },
  },
] as const;

for (const { name, subdomain, t, seed } of LANGUAGES) {
  test.describe(`The staff dashboard in ${name}`, () => {
    test.use({ storageState: sessionFile(subdomain) });

    test("opens on the team's tasks, with both tabs", async ({ page }) => {
      await page.goto(agencyUrl(subdomain, "/"));
      await expect(page.getByRole("heading", { level: 1, name: t.dashboard })).toBeVisible();
      await expect(page.getByRole("tab", { name: new RegExp(t.team) })).toHaveAttribute(
        "aria-selected",
        "true",
      );
      await expect(page.getByRole("tab", { name: new RegExp(t.mine) })).toBeVisible();
      await expect(page.getByText(t.teamSubtitle)).toBeVisible();
      await expect(page.getByRole("list", { name: t.figures })).toBeVisible();
      await expect(page.getByRole("region", { name: t.byStatus })).toBeVisible();
      await expectNoViolations(page);
    });

    test("shows my own status, and the figures follow when I change it", async ({ page }) => {
      await page.goto(agencyUrl(subdomain, "/"));
      await page.getByRole("tab", { name: new RegExp(t.mine) }).click();
      const panel = page.getByRole("region", { name: t.mine });
      await expect(panel.getByRole("link", { name: seed.directorPhase })).toBeVisible();
      const ring = page.getByRole("region", { name: t.byStatus });
      const before = await ring.textContent();

      // Progress changes on the task's own Edit page; here it is only shown.
      await expect(panel.getByRole("table").getByRole("combobox")).toHaveCount(0);
      await panel.getByRole("link", { name: seed.directorPhase }).click();
      await page.waitForURL(/\/phases\//);
      await page.goto(`${page.url().split("?")[0]}/edit?step=team`);
      const mine = page.getByRole("group", { name: t.yourPart });
      const select = page
        .getByRole("listitem")
        .filter({ has: mine })
        .locator("[data-slot=person-status]")
        .getByRole("combobox");
      const current = (await select.textContent())?.trim();
      await select.click();
      const next = t.statuses.find((status) => status !== current)!;
      await page.getByRole("option", { name: next, exact: true }).click();

      await page.getByRole("button", { name: t.saveChanges, exact: true }).click();
      await expect(page).not.toHaveURL(/edit/);
      await page.goto(agencyUrl(subdomain, "/"));
      await page.getByRole("tab", { name: new RegExp(t.mine) }).click();
      await expect(ring).toBeVisible();
      await expect(ring).not.toHaveText(before!);
      await expectNoViolations(page);
    });

    test("filters the list from the status ring, and clears it again", async ({ page }) => {
      await page.goto(agencyUrl(subdomain, "/"));
      const panel = page.getByRole("region", { name: t.team });
      const filter = panel.getByRole("combobox", { name: t.status, exact: true });
      const inRing = page
        .getByRole("region", { name: t.byStatus })
        .getByRole("button", { disabled: false })
        .first();

      await inRing.press("Enter");
      await expect(inRing).toHaveAttribute("aria-pressed", "true");
      const [, status, count] = await inRing.locator("> span").allTextContents();
      await expect(filter).toHaveText(status!);
      await expect(panel.getByRole("link")).toHaveCount(Math.min(Number(count), 10));
      await expectNoViolations(page);

      await inRing.click();
      await expect(inRing).toHaveAttribute("aria-pressed", "false");
      await expect(filter).toHaveText(t.status);
    });

    test("filters the team's tasks by person", async ({ page }) => {
      await page.goto(agencyUrl(subdomain, "/"));
      const panel = page.getByRole("region", { name: t.team });
      await panel.getByRole("combobox", { name: t.person }).click();
      await page.getByRole("option", { name: seed.person }).click();
      await expect(panel.getByRole("link", { name: seed.personsPhase })).toBeVisible();
      await expect(panel.getByRole("link", { name: seed.notPersons })).toHaveCount(0);
      await expectNoViolations(page);
    });
  });

  test.describe(`The dashboard for others in ${name}`, () => {
    test("staff without the team overview see only their own tasks", async ({ page }) => {
      await signInAs(page, subdomain, seed.manager, t.dashboard);
      await expect(page.getByRole("region", { name: t.mine })).toBeVisible();
      await expect(page.getByRole("tab", { name: new RegExp(t.team) })).toHaveCount(0);
      await expectNoViolations(page);
    });

    test("a client sees their updates by month, week and day", async ({ page }) => {
      await signInAs(page, subdomain, seed.client, t.dashboard);
      await expect(page.getByText(t.clientSubtitle)).toBeVisible();
      const month = page.getByRole("tab", { name: t.month });
      await expect(month).toHaveAttribute("aria-selected", "true");
      await expect(page.getByRole("grid")).toBeVisible();
      await expectNoViolations(page);

      await page.getByRole("tab", { name: t.week }).click();
      await expect(page.getByRole("grid")).toHaveCount(0);
      await expect(page.getByRole("button", { pressed: true })).toHaveCount(1);
      await page.getByRole("tab", { name: t.day }).click();
      await expect(page.getByRole("region", { name: t.schedule })).toBeVisible();
      await expect(page.getByText("08:00", { exact: true })).toBeVisible();
      await expectNoViolations(page);

      await month.click();
      // The sample update is a week old, so early in a month it sits in the one before, and
      // this month's busy days may hold only meetings. Walk back a month at a time until a
      // busy day opens onto an update. Only the shown month's own days are tried: picking a
      // neighbouring month's day at the grid's edge would move the calendar to that month.
      const grid = page.getByRole("grid");
      const schedule = page.getByRole("region", { name: t.schedule });
      const updateLink = schedule.getByRole("link", { name: t.open }).first();
      const openADayWithAnUpdate = async () => {
        const [monthName, year] = (await grid.getAttribute("aria-label"))!.split(" ");
        const busyDays = page
          .getByRole("gridcell", { name: new RegExp(`${monthName}.*${year}`) })
          .getByRole("button", { name: t.hasUpdates });
        for (let i = 0; i < (await busyDays.count()); i++) {
          await busyDays.nth(i).click();
          if (await updateLink.isVisible()) return true;
        }
        return false;
      };
      for (let step = 0; step < 12 && !(await openADayWithAnUpdate()); step++) {
        const shown = await grid.getAttribute("aria-label");
        await page.getByRole("button", { name: t.previousMonth }).click();
        // Wait for the new month to render before its data counts, or it reads as empty.
        await expect(grid).not.toHaveAttribute("aria-label", shown ?? "");
        await expect(page.locator('[aria-busy="true"]')).toHaveCount(0);
      }
      await expect(updateLink).toBeVisible();
      await expectNoViolations(page);
    });
  });
}

test.describe("German task counts", () => {
  test.use({ storageState: sessionFile("acme"), locale: "de-DE" });

  test("both task tabs fit after loading counts", async ({ page, isMobile }) => {
    await page.setViewportSize({ width: isMobile ? 320 : 820, height: 760 });
    await page.goto(agencyUrl("acme", "/"));
    const mine = page.getByRole("tab", { name: /Meine Aufgaben/ });
    const team = page.getByRole("tab", { name: /Teamaufgaben/ });
    await expect(team).toHaveAccessibleName(/Teamaufgaben\s*\d+/);
    const cards = page.getByRole("list", { name: "Aufgabenzahlen" }).getByRole("listitem");
    await expect(cards).toHaveCount(4);
    await page.evaluate(() => document.fonts.ready);
    for (const card of await cards.all()) {
      expect(await card.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
    }
    await mine.click();
    await expect(mine).toHaveAccessibleName(/Meine Aufgaben\s*\d+/);
    for (const tab of [mine, team]) {
      await expect(tab).toBeInViewport({ ratio: 1 });
      expect((await tab.boundingBox())!.height).toBeGreaterThanOrEqual(24);
    }
    await expectNoSideScroll(page);
  });
});
