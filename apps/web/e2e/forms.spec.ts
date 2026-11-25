import AxeBuilder from "@axe-core/playwright";
import type { TestInfo } from "@playwright/test";
import ar from "../src/locales/ar.json" with { type: "json" };
import en from "../src/locales/en.json" with { type: "json" };
import { expect, test, type Page } from "./support/fixtures";
import { agencyUrl, DEMO_PASSWORD } from "./support/environment";

type Copy = typeof en.forms;

const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
  "base64",
);

async function expectNoViolations(page: Page) {
  // Colours are only right once fades are over. Endless ones (skeletons) are left out, and
  // a toast that leaves meanwhile cancels its own animation.
  await page.evaluate(() =>
    Promise.all(
      document
        .getAnimations()
        .filter((a) => a.effect?.getComputedTiming().endTime !== Infinity)
        .map((a) => a.finished.catch(() => undefined)),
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

async function expectNoSideScroll(page: Page) {
  const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  expect(wide).toBeLessThanOrEqual(0);
}

const expectFits = async (page: Page) => {
  await expectNoViolations(page);
  await expectNoSideScroll(page);
};

async function signIn(page: Page, subdomain: string, email: string) {
  await page.context().clearCookies();
  await page.goto(agencyUrl(subdomain, "/sign-in"));
  await page.locator("input[type=email]").fill(email);
  await page.locator("input[type=password]").fill(DEMO_PASSWORD);
  await page.locator("button[type=submit]").click();
  await expect(page).not.toHaveURL(/sign-in/);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
}

const isPhone = (info: TestInfo) => info.project.name === "phone";
/** A unique name per run, so the desktop and phone runs never meet. */
const unique = (label: string) =>
  `${label} ${Date.now().toString(36)}${Math.floor(Math.random() * 1e4)}`;
const fill = (text: string, values: Record<string, string | number>) =>
  text.replace(/\{\{(\w+)\}\}/g, (_, key: string) => String(values[key] ?? ""));

const question = (prompt: string, input: Record<string, unknown> = {}) => ({
  id: null,
  type: "text",
  prompt,
  required: true,
  options: [],
  single: false,
  ...input,
});
const checklist = (prompt: string, options: string[], input: Record<string, unknown> = {}) =>
  question(prompt, { type: "checklist", options, ...input });

/** Sends a form through the API as whoever is signed in, for journeys that start after that. */
const sendForm = (page: Page, title: string, sections: unknown[]) =>
  page.evaluate(
    async ({ title, sections }) => {
      const { items } = await (await fetch("/api/forms/clients")).json();
      const response = await fetch("/api/forms", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ clientId: items[0].id, title, description: null, sections }),
      });
      if (!response.ok) throw new Error(await response.text());
      return (await response.json()) as { id: string; client: { id: string; name: string } };
    },
    { title, sections },
  );

/** An admin builds forms only for clients whose team they are on; the demo's may not be on any. */
const putAdminsOnTeams = (page: Page) =>
  page.evaluate(async () => {
    const { items } = await (await fetch("/api/forms/clients")).json();
    for (const { id } of items) {
      const team = await (await fetch(`/api/clients/${id}/staff`)).json();
      for (const { role, candidates } of team.columns) {
        if (role !== "admin") continue;
        for (const candidate of candidates) {
          await fetch(`/api/clients/${id}/staff`, {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ userId: candidate.id }),
          });
        }
      }
    }
  });

const LANGUAGES = [
  {
    name: "English",
    subdomain: "acme",
    m: en.forms,
    shared: en.shared,
    twoLeft: fill(en.forms.fix.count_other, { count: 2 }),
  },
  {
    name: "Arabic",
    subdomain: "beta",
    m: ar.forms as unknown as Copy,
    shared: ar.shared,
    twoLeft: ar.forms.fix.count_two,
  },
] as const;

for (const { name, subdomain, m, shared, twoLeft } of LANGUAGES) {
  const manager = `account-manager@${subdomain}.test`;
  const admin = `admin@${subdomain}.test`;
  const client = `client@${subdomain}.test`;

  const openForms = async (page: Page) => {
    await page.goto(agencyUrl(subdomain, "/forms"));
    await expect(page.getByRole("heading", { level: 1, name: m.title })).toBeVisible();
  };
  const find = async (page: Page, title: string) => {
    await page.getByRole("searchbox").fill(title);
    await expect(card(page, title)).toBeVisible();
  };
  const card = (page: Page, title: string) =>
    page.getByRole("listitem").getByRole("button").filter({ hasText: title });
  const button = (page: Page, label: string) =>
    page.getByRole("button", { name: label, exact: true });
  const answer = (page: Page, id: string) => page.goto(agencyUrl(subdomain, `/forms/${id}/answer`));

  test.describe(`Forms in ${name}`, () => {
    test("a reviewer builds a form step by step and the client gets it", async ({ page }) => {
      const title = unique("Brand questionnaire");
      await signIn(page, subdomain, manager);
      await openForms(page);
      await expectFits(page);
      await page.getByRole("link", { name: m.new }).click();

      // Nothing is blocked silently: Continue goes to what is missing.
      await button(page, m.builder.continue).click();
      await expect(page.getByText(m.check.client).first()).toBeVisible();
      await expect(page.getByText(twoLeft).first()).toBeVisible();
      await expectFits(page);
      await page.getByRole("combobox", { name: m.builder.chooseClient }).click();
      await page.getByRole("option").first().click();
      await page.getByLabel(m.builder.name).fill(title);
      await button(page, m.builder.continue).click();

      // A new form starts with no question, only the four kinds of answer.
      await expect(page.getByText(m.builder.addFirst)).toBeVisible();
      await expectFits(page);
      const pick = (type: keyof Copy["type"]) =>
        page
          .getByRole("button")
          .filter({ hasText: m.type[type] })
          .filter({ hasText: m.typeHint[type] });
      await pick("text").click();
      await page.getByLabel(m.builder.questionText).fill("What is the product name?");
      await button(page, m.builder.done).click();
      await page.getByRole("button", { name: m.builder.addQuestion }).click();
      await pick("checklist").click();
      await page.getByLabel(m.builder.questionText).fill("Where should it run?");
      const option = (n: number) =>
        page.getByRole("textbox", { name: fill(m.builder.option, { number: n }) });
      await option(1).fill("Cairo");
      await option(2).fill("Cairo");
      await option(2).press("Tab");
      await page.getByLabel(m.builder.questionText).focus();
      await expect(page.getByText(/Cairo.*(already an option|موجود)/).first()).toBeVisible();
      await expectFits(page);
      await option(2).fill("Giza");
      await button(page, m.builder.done).click();

      // A question put in between, then moved into a section of its own.
      await page.getByRole("button", { name: m.builder.insertHere }).last().click();
      await pick("file").click();
      await page.getByLabel(m.builder.questionText).fill("Upload your logo");
      await button(page, m.builder.done).click();
      await page.getByRole("button", { name: m.builder.split }).click();
      await page.getByLabel(m.builder.sectionTitle).fill("Second part");
      await button(page, m.builder.continue).click();
      await expect(page.getByText(m.check.sectionEmpty).first()).toBeVisible();
      await pick("paragraph").click();
      await page.getByLabel(m.builder.questionText).fill("Anything else?");
      await page.getByRole("switch", { name: m.question.required }).click();
      await expectFits(page);

      await button(page, m.builder.continue).click();
      await expect(page.getByRole("heading", { level: 2, name: title })).toBeVisible();
      await expect(page.getByText(m.builder.ready)).toBeVisible();
      await expectFits(page);
      await button(page, m.builder.send).click();
      await expect(page.getByText(m.toast.sent)).toBeVisible();
      await find(page, title);
      await expect(card(page, title)).toContainText(m.status.with_client);
    });

    test("work left unsent is asked about, kept and brought back", async ({ page }) => {
      const title = unique("Half done");
      await signIn(page, subdomain, manager);
      await page.goto(agencyUrl(subdomain, "/forms/new"));
      await page.getByLabel(m.builder.name).fill(title);
      await page.getByRole("link", { name: m.builder.back }).click();
      const ask = page.getByRole("alertdialog", { name: m.leave.title });
      await expectNoViolations(page);
      await ask.getByRole("button", { name: m.leave.stay }).click();
      await expect(page.getByLabel(m.builder.name)).toHaveValue(title);
      await page.getByRole("link", { name: m.builder.back }).click();
      await ask.getByRole("button", { name: m.leave.leave }).click();
      await page.getByRole("link", { name: m.new }).click();
      await expect(page.getByText(m.builder.restored)).toBeVisible();
      await expect(page.getByLabel(m.builder.name)).toHaveValue(title);
      await button(page, m.builder.startOver).click();
      await expect(page.getByLabel(m.builder.name)).toHaveValue("");
    });

    test("a form goes through review: returned, changed, approved", async ({ page }) => {
      const title = unique("Clinic consent");
      await signIn(page, subdomain, `director@${subdomain}.test`);
      await putAdminsOnTeams(page);
      await signIn(page, subdomain, admin);
      const form = await sendForm(page, title, [
        { title: null, questions: [question("Who signs?")] },
      ]);

      await signIn(page, subdomain, manager);
      await page.goto(agencyUrl(subdomain, `/forms?open=${form.id}`));
      const reader = page.getByRole("dialog");
      await expect(reader).toContainText("Who signs?");
      await expectFits(page);
      await reader.getByRole("button", { name: m.action.return, exact: true }).click();
      await button(page, m.return.submit).click();
      await expect(page.getByText(m.return.missing)).toBeVisible();
      await page.getByLabel(m.return.note).fill("Ask for the date too.");
      await expectNoViolations(page);
      await button(page, m.return.submit).click();
      await expect(page.getByText(m.toast.returned)).toBeVisible();

      await signIn(page, subdomain, admin);
      await page.goto(agencyUrl(subdomain, `/forms?open=${form.id}`));
      await expect(reader).toContainText("Ask for the date too.");
      await reader.getByRole("button", { name: m.action.edit, exact: true }).click();
      await expect(page.getByText("Ask for the date too.")).toBeVisible();
      await button(page, m.builder.continue).click();
      await button(page, m.builder.continue).click();
      await button(page, m.builder.sendForReview).click();
      await expect(page.getByText(m.toast.sentForReview)).toBeVisible();

      await signIn(page, subdomain, manager);
      await page.goto(agencyUrl(subdomain, `/forms?open=${form.id}`));
      await reader.getByRole("button", { name: m.action.approve }).click();
      await expect(page.getByText(m.toast.approved)).toBeVisible();
    });

    test("a form is withdrawn and sent again", async ({ page }) => {
      const title = unique("Opening hours");
      await signIn(page, subdomain, manager);
      const form = await sendForm(page, title, [
        { title: null, questions: [question("When do you open?")] },
      ]);
      await page.goto(agencyUrl(subdomain, `/forms?open=${form.id}`));
      await button(page, m.action.withdraw).click();
      await expectNoViolations(page);
      await page.getByRole("alertdialog").getByRole("button", { name: m.withdraw.submit }).click();
      await expect(page.getByText(m.toast.withdrawn)).toBeVisible();

      await page.goto(agencyUrl(subdomain, `/forms?open=${form.id}`));
      await button(page, m.action.sendAgain).click();
      await expect(page.getByLabel(m.builder.name)).toHaveValue(title);
      await page.getByRole("combobox", { name: m.builder.chooseClient }).click();
      await page.getByRole("option").first().click();
      await button(page, m.builder.continue).click();
      await button(page, m.builder.continue).click();
      await button(page, m.builder.send).click();
      await expect(page.getByText(m.toast.sent)).toBeVisible();
      await find(page, title);
    });

    test("a client answers a form, stops half way, comes back and sends it", async ({
      page,
    }, info) => {
      const title = unique("Campaign brief");
      await signIn(page, subdomain, manager);
      const form = await sendForm(page, title, [
        {
          title: null,
          questions: [
            question("What is the product name?"),
            checklist("Where should it run?", ["Cairo", "Giza"]),
            question("Upload your logo", { type: "file" }),
            question("Anything else?", { type: "paragraph", required: false }),
          ],
        },
      ]);

      await signIn(page, subdomain, client);
      await openForms(page);
      await find(page, title);
      await expectFits(page);
      await card(page, title).click();
      await expect(page.getByRole("heading", { level: 2, name: title })).toBeVisible();
      await expectFits(page);
      await button(page, m.answer.start).click();
      await button(page, m.answer.next).click();
      await expect(page.getByText(m.answer.needed)).toBeVisible();
      await expectFits(page);
      const text = page.getByRole("textbox", { name: "What is the product name?" });
      await expect(text).toBeFocused();
      await text.fill("Oslo sofa");
      await text.press("Enter");
      await expect(page.getByRole("heading", { name: "Where should it run?" })).toBeVisible();
      await expect(page.getByText(m.save.saved, { exact: true })).toBeVisible();

      await page.getByRole("link", { name: m.answer.saveAndClose }).click();
      await find(page, title);
      await expect(card(page, title)).toContainText(
        fill(m.progress.answered, { done: 1, total: 4 }),
      );
      await card(page, title).click();
      await button(page, m.answer.continue).click();
      await expect(page.getByRole("heading", { name: "Where should it run?" })).toBeVisible();
      if (isPhone(info)) await page.getByRole("checkbox", { name: "Giza" }).check();
      else await page.keyboard.press("b");
      await expect(page.getByRole("checkbox", { name: "Giza" })).toBeChecked();
      await expectFits(page);
      await button(page, m.answer.next).click();

      const choose = async (buffer: Buffer) => {
        const [chooser] = await Promise.all([
          page.waitForEvent("filechooser"),
          page.getByRole("button", { name: m.answer.chooseFile }).click(),
        ]);
        await chooser.setFiles({
          name: "logo.png",
          mimeType: "image/png",
          buffer,
        });
      };
      await choose(Buffer.alloc(5 * 1024 * 1024 + 1));
      await expect(page.getByText(m.answer.fileTooBig)).toBeVisible();
      // Not a picture, whatever its name says: only the server can tell.
      await choose(Buffer.from("not a picture"));
      await expect(page.getByText("logo.png").first()).toBeVisible();
      await expectFits(page);
      await button(page, m.answer.next).click();
      await button(page, m.answer.skip).click();

      await expect(page.getByRole("heading", { name: m.review.title })).toBeVisible();
      await expectFits(page);
      await button(page, m.review.send).click();
      await expect(page.getByText(m.answer.fileType)).toBeVisible();
      await button(page, m.answer.removeFile).click();
      await choose(PNG);
      await button(page, m.answer.next).click();
      await button(page, m.answer.skip).click();
      await button(page, m.review.send).click();
      await expect(page.getByRole("heading", { name: m.sent.title })).toBeVisible();
      await expectFits(page);

      await signIn(page, subdomain, manager);
      await page.goto(agencyUrl(subdomain, `/forms?open=${form.id}`));
      const reader = page.getByRole("dialog");
      await expect(reader).toContainText("Oslo sofa");
      await expect(reader).toContainText("logo.png");
      await expectFits(page);
      const [download] = await Promise.all([
        page.waitForEvent("download"),
        reader.getByRole("link", { name: m.action.export }).click(),
      ]);
      expect(download.suggestedFilename()).toMatch(/\.xlsx$/);

      await page.goto(agencyUrl(subdomain, `/clients/${form.client.id}`));
      const responses = page.getByRole("region", { name: m.profile.responses });
      await responses.getByRole("button").filter({ hasText: title }).click();
      await expect(reader).toContainText("Oslo sofa");
      await reader.getByRole("button", { name: shared.close }).click();
      await expectFits(page);
    });

    test("a long form is answered a section at a time and not sent unfinished", async ({
      page,
    }, info) => {
      const title = unique("Discovery");
      await signIn(page, subdomain, manager);
      const form = await sendForm(page, title, [
        { title: "Your company", questions: [question("Legal name?"), question("Since when?")] },
        {
          title: "Your customers",
          questions: [checklist("How many?", ["Few", "Many"], { single: true, required: false })],
        },
      ]);
      await signIn(page, subdomain, client);
      await answer(page, form.id);
      await button(page, m.answer.start).click();
      await page.getByRole("textbox", { name: "Legal name?" }).fill("Nile Furniture");
      await page.getByRole("textbox", { name: "Legal name?" }).press("Enter");
      await expect(page.getByRole("textbox", { name: "Since when?" })).toBeFocused();
      await expectFits(page);
      await button(page, m.answer.nextSection).click();
      await page.getByRole("radio", { name: "Many" }).check();
      await button(page, m.answer.clearChoice).click();
      await expect(page.getByRole("radio", { name: "Many" })).not.toBeChecked();
      if (isPhone(info)) {
        await button(page, m.answer.allSections).click();
        await expectFits(page);
        await page.keyboard.press("Escape");
      }
      await button(page, m.answer.review).click();

      await expect(
        page.getByRole("heading", { name: fill(m.review.needed_one, { count: 1 }) }),
      ).toBeVisible();
      await expectFits(page);
      await button(page, m.review.send).click();
      await expect(page.getByText(m.answer.needed)).toBeVisible();
      await page.getByRole("textbox", { name: "Since when?" }).fill("2009");
      await button(page, m.answer.nextSection).click();
      await button(page, m.answer.review).click();
      await button(page, m.review.send).click();
      await expect(page.getByRole("heading", { name: m.sent.title })).toBeVisible();
      await page.reload();
      await expect(page.getByRole("heading", { level: 2, name: title })).toBeVisible();
      await expect(page.getByText("2009")).toBeVisible();
    });

    test("the ring and the filters narrow the list, and the list view is remembered", async ({
      page,
    }) => {
      const title = unique("Feedback");
      await signIn(page, subdomain, manager);
      await sendForm(page, title, [{ title: null, questions: [question("How was it?")] }]);
      await openForms(page);
      const status = page.getByRole("region", { name: m.summary.title });
      await status.getByRole("button").filter({ hasText: m.heading.with_client }).click();
      await expect(
        page.getByRole("heading", { level: 2, name: new RegExp(m.heading.with_client) }),
      ).toBeVisible();
      await button(page, shared.view.list).click();
      await expectFits(page);
      await page.reload();
      await expect(button(page, shared.view.list)).toHaveAttribute("aria-pressed", "true");
      await page.getByRole("searchbox").fill("no form is called this");
      await expect(page.getByText(m.empty.noMatch)).toBeVisible();
      await button(page, m.empty.clear).click();
      await find(page, title);
    });

    test("every screen is readable in the dark theme", async ({ page }) => {
      const title = unique("Dark");
      await page.emulateMedia({ colorScheme: "dark" });
      await signIn(page, subdomain, manager);
      const form = await sendForm(page, title, [
        { title: "One", questions: [question("First?"), checklist("Second?", ["a", "b"])] },
        { title: "Two", questions: [question("Third?", { required: false })] },
      ]);
      await openForms(page);
      await expectFits(page);
      await page.goto(agencyUrl(subdomain, `/forms?open=${form.id}`));
      await expect(page.getByRole("dialog")).toContainText("First?");
      await expectNoViolations(page);
      await page.goto(agencyUrl(subdomain, `/forms/${form.id}/edit`));
      await button(page, m.builder.continue).click();
      await page.getByRole("button").filter({ hasText: "Second?" }).click();
      await page.getByRole("textbox", { name: m.builder.questionText }).fill("");
      await button(page, m.builder.done).click();
      await expect(button(page, m.fix.fix)).toBeVisible();
      await expectFits(page);
      await page.getByRole("button", { name: m.builder.addSection }).click();
      await page.getByRole("link", { name: m.builder.back }).click();
      await page.getByRole("alertdialog").getByRole("button", { name: m.leave.leave }).click();

      await signIn(page, subdomain, client);
      await answer(page, form.id);
      await expectFits(page);
      await button(page, m.answer.start).click();
      await page.getByRole("textbox", { name: "First?" }).fill("Yes");
      await page.getByRole("checkbox", { name: "b" }).check();
      await expectFits(page);
      await button(page, m.answer.nextSection).click();
      await button(page, m.answer.review).click();
      await expectFits(page);
      await button(page, m.review.send).click();
      await expect(page.getByRole("heading", { name: m.sent.title })).toBeVisible();
      await expectFits(page);
    });
  });
}
