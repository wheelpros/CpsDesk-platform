import type { CreatePostInput } from "@cpsdesk/contracts";
import type { Locator } from "@playwright/test";
import ar from "../src/locales/ar/index";
import en from "../src/locales/en/index";
import { agencyUrl, sessionFile } from "./support/environment";
import { expect, test, type Page } from "./support/fixtures";

async function createDraft(page: Page, draft: CreatePostInput): Promise<string> {
  return page.evaluate(async (draft) => {
    const response = await fetch("/api/content", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(draft),
    });
    if (!response.ok) throw new Error(`Create draft: ${response.status}`);
    const { id } = await response.json();
    if (typeof id !== "string") throw new Error("Missing draft id");
    return id;
  }, draft);
}

async function deleteDrafts(page: Page, ids: string[]) {
  await page.evaluate(async (ids) => {
    await Promise.all(
      ids.map(async (id) => {
        const response = await fetch(`/api/content/${id}`, {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ confirm: "DELETE" }),
        });
        if (!response.ok) throw new Error(`Delete draft: ${response.status}`);
      }),
    );
  }, ids);
}

async function seedTasks(
  page: Page,
  ids: string[],
  { prefix, requireEstimate }: { prefix: string; requireEstimate: boolean },
) {
  const userId = await page.evaluate(async () => {
    const { id } = await (await fetch("/api/auth/me")).json();
    if (typeof id !== "string") throw new Error("Missing signed-in user");
    return id;
  });
  for (let index = 1; index <= 12; index++) {
    ids.push(
      await createDraft(page, {
        title: `${prefix} ${String(index).padStart(2, "0")}`,
        clientId: null,
        platform: null,
        type: "social",
        shape: "square",
        caption: "",
        link: null,
        priority: "medium",
        dueDate: null,
        notes: null,
        date: null,
        time: null,
        publishNow: false,
        teammates: [{ userId, requireEstimate: index === 5 && requireEstimate }],
      }),
    );
  }
}

function task(panel: Locator, title: string) {
  const link = panel.getByRole("link", { name: title, exact: true });
  const row = panel
    .getByRole("row")
    .or(panel.getByRole("listitem"))
    .filter({
      has: panel.page().getByRole("link", { name: title, exact: true }),
    });
  return { link, trigger: row.getByRole("combobox") };
}

async function startTask(trigger: Locator, copy: typeof en, requireEstimate = false) {
  const page = trigger.page();
  const { estimates, workTeam } = copy;
  await expect(trigger).toHaveText(workTeam.status.todo);
  await trigger.click();
  const menu = page.getByRole("listbox");
  await expect(menu).toBeInViewport();
  const refresh = page.waitForResponse("**/api/dashboard/my-work");
  await page.getByRole("option", { name: workTeam.status.in_progress, exact: true }).click();
  if (requireEstimate) {
    const dialog = page.getByRole("dialog");
    await dialog.getByLabel(estimates.minutes, { exact: true }).fill("30");
    await dialog.getByRole("button", { name: estimates.start, exact: true }).click();
    await expect(dialog).toHaveCount(0);
  }
  await expect(page.getByText(copy.content.work.saved, { exact: true }).last()).toBeVisible();
  expect((await refresh).ok()).toBe(true);
}

async function checkFilteredPage(panel: Locator, copy: typeof en, prefix: string) {
  const status = panel.getByRole("combobox", { name: copy.dashboard.filters.status, exact: true });
  await status.click();
  await panel
    .page()
    .getByRole("option", { name: new RegExp(copy.dashboard.status.todo) })
    .click();
  const pager = panel.getByRole("navigation", { name: copy.dashboard.pager.mine });
  await pager.getByRole("button", { name: copy.shared.pager.next }).click();
  const links = panel.getByRole("link", { name: new RegExp(prefix) });
  await expect(links).toHaveCount(1);
  const last = task(panel, `${prefix} 12`);
  await startTask(last.trigger, copy);
  await expect(last.link).toHaveCount(0);
  await expect(pager).toHaveCount(0);
  await expect(links).toHaveCount(10);
  await expect(status).toHaveText(copy.dashboard.status.todo);
  await expect(panel.getByRole("searchbox")).toHaveValue(prefix);
}

async function checkTeamOrder(page: Page, copy: typeof en, prefix: string) {
  const team = copy.dashboard.teamPanel.title;
  await page.getByRole("tab", { name: new RegExp(team) }).click();
  const panel = page.getByRole("region", { name: team });
  await panel.getByRole("searchbox").fill(prefix);
  const links = panel.getByRole("link", { name: new RegExp(prefix) });
  await expect(links).toHaveCount(10);
  await expect(task(panel, `${prefix} 05`).link).toHaveCount(0);
  await panel.getByRole("button", { name: copy.shared.pager.next }).click();
  await expect(links).toHaveText([`${prefix} 05`, `${prefix} 12`]);
}

for (const [agency, copy] of [
  ["acme", en],
  ["beta", ar],
] as const) {
  test.describe(`Content position on ${agency}`, () => {
    test.use({ storageState: sessionFile(agency) });
    test("starting one of twelve tasks keeps it on the current page and in view", async ({
      page,
      isMobile,
    }) => {
      test.slow();
      await page.setViewportSize({ width: isMobile ? 375 : 1280, height: 600 });
      const prefix = `Position ${crypto.randomUUID().slice(0, 8)}`;
      const ids: string[] = [];
      await page.goto(agencyUrl(agency, "/content"));
      try {
        const requireEstimate = agency === "beta";
        await seedTasks(page, ids, { prefix, requireEstimate });
        await page.goto(agencyUrl(agency));
        const mine = copy.dashboard.myPanel.title;
        await page.getByRole("tab", { name: new RegExp(mine) }).click();
        const panel = page.getByRole("region", { name: mine });
        const search = panel.getByRole("searchbox");
        await search.fill(prefix);
        const links = panel.getByRole("link", { name: new RegExp(prefix) });
        await expect(links).toHaveCount(10);
        const { trigger, link } = task(panel, `${prefix} 05`);
        await expect(trigger).not.toBeInViewport();
        await startTask(trigger, copy, requireEstimate);
        await expect(trigger).toBeEnabled();
        await expect(trigger).toHaveText(copy.workTeam.status.in_progress);
        await expect(link).toBeInViewport();
        await expect(trigger).toBeInViewport();
        await expect(trigger).toBeFocused();
        await expect(search).toHaveValue(prefix);
        await expect(links).toHaveCount(10);
        await expect(links.last()).toHaveText(`${prefix} 05`);
        expect(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
          ),
        ).toBe(true);

        await page.setViewportSize({ width: isMobile ? 1280 : 375, height: 600 });
        await expect(
          panel.getByRole(isMobile ? "row" : "listitem").filter({ hasText: `${prefix} 05` }),
        ).toBeVisible();
        await expect(trigger).toBeFocused();
        await expect(trigger).toBeInViewport();
        await checkFilteredPage(panel, copy, prefix);
        await checkTeamOrder(page, copy, prefix);
      } finally {
        await deleteDrafts(page, ids);
      }
    });
  });
}
