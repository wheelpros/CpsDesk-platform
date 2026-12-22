/* A cancelled meeting stays reachable: from its notice, with the reason, and on the Cancelled tab. */
import ar from "../src/locales/ar/index";
import en from "../src/locales/en/index";
import { agencyUrl } from "./support/environment";
import { expect, test, type Page } from "./support/fixtures";
import { expectFits, signIn, unique } from "./support/portal";

type Copy = typeof en.meetings;

const AGENCIES = [
  { name: "English", subdomain: "acme", m: en.meetings },
  { name: "Arabic", subdomain: "beta", m: ar.meetings as Copy },
] as const;

/** One call to the API from the signed-in page. */
const callApi = <T>(page: Page, url: string, body?: object): Promise<T> =>
  page.evaluate(
    async ([to, payload]) => {
      const res = await fetch(to, {
        ...(payload && {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(payload),
        }),
      });
      if (!res.ok) throw new Error(`${to} answered ${res.status}`);
      return res.json();
    },
    [url, body] as const,
  );

/** Books `client@`'s company through the API: these tests are about what happens afterwards. */
async function bookMeeting(page: Page, subdomain: string, topic: string): Promise<string> {
  const clients = await callApi<{ items: { id: string; ownerEmail: string | null }[] }>(
    page,
    "/api/clients",
  );
  const mine = clients.items.find((c) => c.ownerEmail === `client@${subdomain}.test`)!;
  // Far enough apart that parallel runs don't clash on the same host.
  const minutes = 5 * Math.floor(Math.random() * 12 * 24 * 60);
  const startsAt = new Date(Date.now() + 30 * 86_400_000 + minutes * 60_000).toISOString();
  const meeting = await callApi<{ id: string }>(page, "/api/meetings", {
    mode: "direct",
    attendee: { kind: "client", clientAccountId: mine.id },
    topic,
    notes: "",
    startsAt,
    durationMinutes: 30,
    timeZone: "Europe/London",
  });
  return meeting.id;
}

for (const { name, subdomain, m } of AGENCIES) {
  const manager = `account-manager@${subdomain}.test`;
  const client = `client@${subdomain}.test`;

  test.describe(`Cancelled meetings in ${name}`, () => {
    test("staff open what a client cancelled from its notice and read why", async ({ page }) => {
      const topic = unique("Budget");
      const reason = unique("Our office is closed");
      await signIn(page, subdomain, manager);
      const id = await bookMeeting(page, subdomain, topic);

      await signIn(page, subdomain, client);
      await page.goto(agencyUrl(subdomain, `/?meeting=${id}`));
      await page.getByRole("dialog").getByRole("button", { name: m.actions.cancel }).click();
      const confirm = page.getByRole("alertdialog");
      await confirm.getByRole("textbox").fill(reason);
      await confirm.getByRole("button", { name: m.actions.cancel }).click();
      await expect(confirm).toBeHidden();

      await signIn(page, subdomain, manager);
      await page.goto(agencyUrl(subdomain, "/notifications"));
      const notice = page.getByRole("main").getByRole("link").filter({ hasText: topic }).first();
      await expect(notice).toContainText(reason);
      await notice.click();
      const details = page.getByRole("dialog");
      await expect(details).toContainText(topic);
      await expect(details).toContainText(reason);
      await expectFits(page);
      await expect(page).toHaveURL(/\/appointments$/);
      await page.keyboard.press("Escape");

      const lists = page.getByRole("region", { name: m.tabs.label });
      await lists.getByRole("tab", { name: m.tabs.cancelled }).click();
      const row = lists.getByRole("listitem").filter({ hasText: topic });
      await expect(row).toContainText(reason);
      await expectFits(page);
    });

    test("a client reads a cancelled meeting that came without a reason", async ({ page }) => {
      const topic = unique("Check-in");
      await signIn(page, subdomain, manager);
      const id = await bookMeeting(page, subdomain, topic);
      await callApi(page, `/api/meetings/${id}/cancel`, { reason: "", version: 1 });

      await signIn(page, subdomain, client);
      await page.goto(agencyUrl(subdomain, `/?meeting=${id}`));
      const details = page.getByRole("dialog");
      await expect(details).toContainText(topic);
      await expect(details).toContainText(m.calledOff.noReason);
      await page.keyboard.press("Escape");
      const mine = page.getByRole("region", { name: m.yourMeetings });
      await mine.getByRole("tab", { name: m.tabs.cancelled }).click();
      await expect(mine.getByRole("listitem").filter({ hasText: topic })).toBeVisible();
      await expectFits(page);
    });

    test("a link to a meeting that can't be seen says so", async ({ page }) => {
      await signIn(page, subdomain, manager);
      const nowhere = "00000000-0000-4000-8000-000000000000";
      await page.goto(agencyUrl(subdomain, `/appointments?meeting=${nowhere}`));
      await expect(page.getByText(m.errors.gone)).toBeVisible();
      await expect(page).toHaveURL(/\/appointments$/);
    });
  });
}
