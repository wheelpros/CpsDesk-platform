import AxeBuilder from "@axe-core/playwright";
import ar from "../src/locales/ar.json" with { type: "json" };
import en from "../src/locales/en.json" with { type: "json" };
import { expect, test, type Page } from "./support/fixtures";
import { agencyUrl, DEMO_PASSWORD, latestEmailTo } from "./support/environment";

type Copy = typeof en.meetings;

async function expectNoViolations(page: Page) {
  await page
    .locator("[data-sonner-toaster]")
    .evaluateAll((toasters) =>
      Promise.all(
        toasters.flatMap((el) => el.getAnimations({ subtree: true }).map((a) => a.finished)),
      ),
    );
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(
    results.violations.map(
      (v) => `${v.id}: ${v.nodes.map((n) => `${n.target} ${n.failureSummary}`).join(" | ")}`,
    ),
  ).toEqual([]);
}

async function signIn(page: Page, subdomain: string, email: string) {
  await page.goto(agencyUrl(subdomain, "/sign-in"));
  await page.locator("input[type=email]").fill(email);
  await page.locator("input[type=password]").fill(DEMO_PASSWORD);
  await page.locator("button[type=submit]").click();
  await expect(page).not.toHaveURL(/sign-in/);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
}

/** Fills {{name}} the way i18next does, minus the bidi isolates toasts add. */
const fill = (text: string, values: Record<string, string>) =>
  text.replace(/\{\{(\w+)\}\}/g, (_, key: string) => values[key] ?? "");
const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const loosely = (text: string) => new RegExp(escape(text));
/** A toast's sentence with its values, which may sit inside bidi isolates. */
const toastText = (template: string, values: Record<string, string>) =>
  new RegExp(
    escape(template).replace(
      /\\\{\\\{(\w+)\\\}\\\}/g,
      (_, key: string) => `.?${escape(values[key] ?? "")}.?`,
    ),
  );

/** A unique topic and time per run, so the desktop and phone runs never clash. */
const unique = (label: string) =>
  `${label} ${Date.now().toString(36)}${Math.floor(Math.random() * 1e4)}`;
const randomTime = () =>
  `${String(9 + Math.floor(Math.random() * 8)).padStart(2, "0")}:${String(5 * Math.floor(Math.random() * 12)).padStart(2, "0")}`;

const LANGUAGES = [
  {
    name: "English",
    subdomain: "acme",
    m: en.meetings,
    nav: en.nav,
    shared: en.shared,
    cal: en.dashboard.calendar,
  },
  {
    name: "Arabic",
    subdomain: "beta",
    m: ar.meetings as Copy,
    nav: ar.nav,
    shared: ar.shared,
    cal: ar.dashboard.calendar,
  },
] as const;

for (const { name, subdomain, m, nav, cal } of LANGUAGES) {
  const manager = `account-manager@${subdomain}.test`;
  const client = `client@${subdomain}.test`;

  test.describe(`Meetings in ${name}`, () => {
    test("staff book a client, and the client sees it on their dashboard", async ({ page }) => {
      const topic = unique("Kickoff");
      await signIn(page, subdomain, manager);
      await page.goto(agencyUrl(subdomain, "/appointments"));
      await expect(page.getByRole("heading", { level: 1, name: nav.appointments })).toBeVisible();
      await expectNoViolations(page);

      await page.getByRole("button", { name: m.new }).click();
      const dialog = page.getByRole("dialog", { name: m.form.titleNew });
      await dialog.getByRole("combobox", { name: m.form.chooseClient }).click();
      await page.getByRole("option").first().click();
      await dialog.getByLabel(m.topic).fill(topic);
      await dialog.getByLabel(m.time, { exact: true }).fill(randomTime());
      await expectNoViolations(page);
      await dialog.getByRole("button", { name: m.form.book, exact: true }).click();
      const anyway = dialog.getByRole("button", { name: m.form.bookAnyway });
      await expect(page.getByText(toastText(m.toast.booked, { topic })).or(anyway)).toBeVisible();
      if (await anyway.isVisible()) await anyway.click();
      await expect(page.getByText(toastText(m.toast.booked, { topic }))).toBeVisible();

      await page.context().clearCookies();
      await signIn(page, subdomain, client);
      const mine = page.getByRole("region", { name: m.yourMeetings });
      await expect(mine.getByRole("button", { name: loosely(topic) }).first()).toBeVisible();
      await expectNoViolations(page);
    });

    test("a client asks for an open time, and staff confirm it", async ({ page }) => {
      const topic = unique("Review");
      await signIn(page, subdomain, client);
      await page.getByRole("button", { name: m.request }).click();
      const dialog = page.getByRole("dialog", { name: m.requestForm.title });
      await dialog.getByLabel(m.topic).fill(topic);
      await dialog.getByRole("radio").first().click();
      await expectNoViolations(page);
      await dialog.getByRole("button", { name: m.requestForm.send }).click();
      await expect(page.getByText(toastText(m.toast.requested, { topic }))).toBeVisible();
      const mine = page.getByRole("region", { name: m.yourMeetings });
      await mine.getByRole("tab", { name: new RegExp(m.tabs.pending) }).click();
      await expect(mine.getByRole("button", { name: loosely(topic) }).first()).toBeVisible();

      await page.context().clearCookies();
      await signIn(page, subdomain, manager);
      await page.goto(agencyUrl(subdomain, "/appointments"));
      const lists = page.getByRole("region", { name: m.tabs.label });
      await lists.getByRole("button", { name: fill(m.actions.more, { topic }) }).click();
      await page.getByRole("menuitem", { name: m.actions.confirm }).click();
      const confirm = page.getByRole("alertdialog");
      await expectNoViolations(page);
      await confirm.getByRole("button", { name: m.actions.confirm }).click();
      await expect(page.getByText(toastText(m.toast.confirmed, { topic }))).toBeVisible();
    });

    test("staff open a meeting's details as a pop-up and set their hours", async ({ page }) => {
      await signIn(page, subdomain, manager);
      await page.goto(agencyUrl(subdomain, "/appointments"));
      const lists = page.getByRole("region", { name: m.tabs.label });
      await lists.getByRole("tab", { name: new RegExp(m.tabs.upcoming) }).click();
      await lists.getByRole("listitem").first().getByRole("button").first().click();
      await expect(page.getByRole("dialog")).toBeVisible();
      await expectNoViolations(page);
      await page.keyboard.press("Escape");

      await page.getByRole("button", { name: m.availability }).click();
      const hours = page.getByRole("dialog", { name: m.availabilityForm.title });
      await expect(hours.getByRole("group", { name: m.availabilityForm.hours })).toBeVisible();
      await expectNoViolations(page);
      await hours.getByRole("button", { name: m.availabilityForm.save }).click();
      await expect(page.getByText(m.toast.availability)).toBeVisible();
    });

    test("staff start a meeting from an empty time and open it on the hours", async ({ page }) => {
      const topic = unique("Grid");
      const time = `${String(9 + Math.floor(Math.random() * 10)).padStart(2, "0")}:30`;
      await signIn(page, subdomain, manager);
      await page.goto(agencyUrl(subdomain, "/appointments"));
      await page.getByRole("tab", { name: cal.day, exact: true }).click();
      await page.getByRole("button", { name: cal.next.day }).click();
      await expect(page.locator('[aria-busy="true"]')).toHaveCount(0);
      const hours = page.locator("[data-slot-time]");
      // Earlier runs may have covered the middle of the row; its event still reaches it.
      await hours.and(page.locator(`[data-slot-time$="T${time}"]`)).dispatchEvent("click");

      const dialog = page.getByRole("dialog", { name: m.form.titleNew });
      await expect(dialog.getByLabel(m.time, { exact: true })).toHaveValue(time);
      await dialog.getByRole("combobox", { name: m.form.chooseClient }).click();
      await page.getByRole("option").first().click();
      await dialog.getByLabel(m.topic).fill(topic);
      await dialog.getByRole("button", { name: m.form.book, exact: true }).click();
      const anyway = dialog.getByRole("button", { name: m.form.bookAnyway });
      const booked = page.getByText(toastText(m.toast.booked, { topic }));
      await expect(booked.or(anyway)).toBeVisible();
      if (await anyway.isVisible()) await anyway.click();
      await expect(booked).toBeVisible();

      const block = page.getByRole("button", {
        name: new RegExp(`^${time} .*${escape(topic)}.*${escape(m.state.staff.confirmed)}$`),
      });
      await expectNoViolations(page);
      await block.press("Enter");
      await expect(page.getByRole("dialog")).toContainText(topic);
    });

    test("a guest books from an emailed link without an account", async ({ page, request }) => {
      const topic = unique("Intro");
      const email = `guest-${Date.now()}-${Math.floor(Math.random() * 1e4)}@example.com`;
      await signIn(page, subdomain, manager);
      await page.goto(agencyUrl(subdomain, "/appointments"));
      await page.getByRole("button", { name: m.bookingLink }).click();
      const dialog = page.getByRole("dialog", { name: m.link.title });
      await dialog.getByRole("radio", { name: m.form.guest }).check();
      await dialog.getByLabel(m.form.guestName).fill("Sam Guest");
      await dialog.getByLabel(m.form.guestEmail).fill(email);
      await dialog.getByLabel(m.topic).fill(topic);
      const sent = new Date();
      await dialog.getByRole("button", { name: m.link.send }).click();
      await expect(page.getByText(toastText(m.toast.linkSent, { email }))).toBeVisible();

      const mail = await latestEmailTo(request, email, sent);
      const link = /https?:\/\/\S+\/book#token=[\w-]{43}/.exec(mail.text)![0];
      await page.context().clearCookies();
      await page.goto(link.replace(/^https?:\/\/[^/]+/, agencyUrl(subdomain, "")));
      await expect(page.getByRole("heading", { level: 1, name: m.book.title })).toBeVisible();
      await page.getByRole("radio").first().click();
      await expectNoViolations(page);
      await page.getByRole("button", { name: m.book.pick }).click();
      await expect(page.getByRole("heading", { level: 1, name: m.book.picked })).toBeVisible();
    });
  });
}
