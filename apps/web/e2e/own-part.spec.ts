import ar from "../src/locales/ar/index";
import en from "../src/locales/en/index";
import { formatList } from "../src/shared/lib/lists";
import { agencyUrl } from "./support/environment";
import { expect, test, type Page } from "./support/fixtures";
import { expectFits, fill, signIn, unique } from "./support/portal";

/** A one-pixel PNG. */
const PICTURE = {
  name: "cover.png",
  mimeType: "image/png",
  buffer: Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==",
    "base64",
  ),
};

async function api<Reply>(page: Page, method: string, url: string, body?: object): Promise<Reply> {
  return page.evaluate(
    async ([method, url, body]) => {
      const headers = { "Content-Type": "application/json" };
      const reply = await fetch(url, { method, headers, body });
      if (!reply.ok) throw new Error(`${method} ${url}: ${reply.status}`);
      return reply.status === 204 ? null : reply.json();
    },
    [method, url, body && JSON.stringify(body)] as const,
  );
}

const remove = (page: Page, url: string) => api(page, "DELETE", url, { confirm: "DELETE" });

/** Someone's id, which only they can ask for by their email; leaves the page signed in as them. */
async function idOf(page: Page, subdomain: string, email: string) {
  await signIn(page, subdomain, email);
  return (await api<{ id: string }>(page, "GET", "/api/auth/me")).id;
}

/** Chooses Done, which waits until everything they were given is in. */
async function chooseDone(page: Page, copy: typeof en) {
  await page.getByRole("combobox", { name: copy.workInputs.myProgress }).click();
  await page.getByRole("option", { name: copy.workTeam.status.done }).click();
}

const save = (page: Page, copy: typeof en) =>
  page.getByRole("button", { name: copy.workForm.saveChanges, exact: true }).click();

for (const { lang, subdomain, copy } of [
  { lang: "en", subdomain: "acme", copy: en },
  { lang: "ar", subdomain: "beta", copy: ar as unknown as typeof en },
]) {
  const { workInputs, dashboard, content, projects } = copy;
  const director = `director@${subdomain}.test`;
  const member = `admin@${subdomain}.test`;
  const asked = (names: string[], text: string) => fill(text, { inputs: formatList(names, lang) });

  test.describe(`A teammate's own part in ${lang === "en" ? "English" : "Arabic"}`, () => {
    test("adds only what they were given to a post, then finishes", async ({ page }) => {
      test.slow();
      const title = unique("Own part");
      const userId = await idOf(page, subdomain, member);
      await signIn(page, subdomain, director);
      const { id } = await api<{ id: string }>(page, "POST", "/api/content", {
        title,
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
        teammates: [{ userId, assignmentNote: "Write the launch text", inputs: ["caption"] }],
      });
      try {
        // The lead ticks one more input, and sees what is still to come.
        await page.goto(agencyUrl(subdomain, `/content/${id}/edit?step=team`));
        await page.getByRole("checkbox", { name: workInputs.post.image, exact: true }).check();
        await expect(page.getByRole("region", { name: workInputs.progress })).toContainText(
          workInputs.notAdded,
        );
        await expectFits(page);
        await page.getByRole("button", { name: copy.workForm.saveDraft, exact: true }).click();
        await expect(page).toHaveURL(new RegExp(`/content/${id}(\\?|$)`));

        // Their dashboard shows the draft, what is missing, and no way to change it there.
        await signIn(page, subdomain, member);
        const tasks = page.getByRole("region", { name: dashboard.myPanel.title });
        await tasks.getByRole("searchbox").fill(title);
        const { caption, image } = workInputs.post;
        await expect(
          tasks.getByText(asked([caption, image], workInputs.notAddedList)),
        ).toBeVisible();
        const task = tasks
          .getByRole("row")
          .or(tasks.getByRole("listitem"))
          .filter({ hasText: title });
        await expect(task.getByText(copy.dashboard.status.todo, { exact: true })).toBeVisible();
        await expect(task.getByRole("combobox")).toHaveCount(0);
        await tasks.getByRole("link", { name: title }).click();

        // The details stay to read; Edit opens their inputs and nothing else of the post.
        await page.getByRole("tab", { name: content.details.tabs.team }).click();
        await expect(page.getByRole("tabpanel").getByRole("combobox")).toHaveCount(0);
        await expect(page.getByRole("tabpanel").getByRole("textbox")).toHaveCount(0);
        await page.getByRole("link", { name: content.details.edit }).first().click();
        const mine = page.getByRole("region", { name: workInputs.yours });
        await expect(mine).toContainText("Write the launch text");
        await expect(page.getByLabel(content.form.title, { exact: true })).toHaveCount(0);
        await expect(page.getByLabel(copy.workForm.link, { exact: true })).toHaveCount(0);
        await expectFits(page);

        await chooseDone(page, copy);
        await save(page, copy);
        await expect(mine.getByText(asked([caption, image], workInputs.beforeDone))).toBeVisible();
        await expectFits(page);

        await mine.getByRole("textbox", { name: caption }).fill("We are live");
        await mine.locator("input[type=file]").setInputFiles(PICTURE);
        await mine.getByRole("textbox", { name: workInputs.myNote }).fill("Ready to check");
        await save(page, copy);
        await expect(page.getByText(workInputs.saved)).toBeVisible();
        await expect(page).toHaveURL(new RegExp(`/content/${id}(\\?|$)`));
        await expect(page.getByText("We are live")).toBeVisible();
        await page.getByRole("tab", { name: content.details.tabs.team }).click();
        await expect(page.getByText("Ready to check")).toBeVisible();
        await expect(page.getByText(copy.workTeam.status.done, { exact: true })).toBeVisible();
        await expectFits(page);
      } finally {
        await signIn(page, subdomain, director);
        await remove(page, `/api/content/${id}`);
      }
    });

    test("adds a cover to a phase and is asked before leaving it unsaved", async ({ page }) => {
      test.slow();
      const title = unique("Own phase");
      const userId = await idOf(page, subdomain, member);
      await signIn(page, subdomain, director);
      const options = await api<{ clients: { id: string }[] }>(
        page,
        "GET",
        "/api/projects/form-options",
      );
      const project = await api<{ id: string }>(page, "POST", "/api/projects", {
        clientId: options.clients[0]!.id,
        title,
        description: null,
        startDate: "2026-11-01",
        endDate: "2026-12-31",
        status: "active",
        progress: 0,
        managerId: null,
        memberIds: [userId],
      });
      try {
        const phase = await api<{ id: string }>(
          page,
          "POST",
          `/api/projects/${project.id}/phases`,
          {
            title,
            description: "",
            link: null,
            priority: "medium",
            dueDate: null,
            notes: null,
            date: null,
            time: null,
            publishNow: false,
            teammates: [{ userId, requireEstimate: true, inputs: ["cover"] }],
            idempotencyKey: crypto.randomUUID(),
          },
        );
        await signIn(page, subdomain, member);
        await page.goto(agencyUrl(subdomain, `/projects/${project.id}/phases/${phase.id}/edit`));
        const mine = page.getByRole("region", { name: workInputs.yours });
        await mine.locator("input[type=file]").setInputFiles(PICTURE);
        await expect(mine.getByRole("combobox", { name: workInputs.myProgress })).toHaveText(
          copy.workTeam.status.in_progress,
        );
        await expectFits(page);

        await page.getByRole("link", { name: copy.shared.cancel }).click();
        const leaving = page.getByRole("alertdialog");
        await leaving.getByRole("button", { name: copy.shared.stay }).click();

        await save(page, copy);
        await expect(mine.getByText(copy.estimates.invalid)).toBeVisible();
        await mine.getByLabel(copy.estimates.hours, { exact: true }).fill("2");
        await chooseDone(page, copy);
        await save(page, copy);
        await expect(page.getByText(workInputs.saved)).toBeVisible();
        await page.getByRole("tab", { name: projects.phasePage.tabs.team }).click();
        await expect(page.getByText(copy.workTeam.status.done, { exact: true })).toBeVisible();
        await expectFits(page);
      } finally {
        await signIn(page, subdomain, director);
        await remove(page, `/api/projects/${project.id}`);
      }
    });
  });
}
