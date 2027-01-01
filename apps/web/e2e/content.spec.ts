import { formatEstimate } from "../src/shared/estimates/estimate-duration";
import ar from "../src/locales/ar/index";
import en from "../src/locales/en/index";
import { expectNoViolations } from "./support/accessibility";
import { agencyUrl, DEMO_PASSWORD } from "./support/environment";
import { expect, test, type Locator, type Page } from "./support/fixtures";

type Copy = typeof en.content;

/** A one-pixel PNG. */
const PIXEL_PNG =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==";

const LANGUAGES = [
  {
    name: "English",
    subdomain: "acme",
    client: "Northwind Trading",
    m: en.content,
    form: en.workForm,
    team: en.workTeam,
    inputs: en.workInputs,
    files: en.projects.files,
    estimates: en.estimates,
    approvals: en.approvals,
    shared: en.shared,
  },
  {
    name: "Arabic",
    subdomain: "beta",
    client: "مطاعم الواحة",
    m: ar.content as unknown as Copy,
    form: ar.workForm as unknown as typeof en.workForm,
    team: ar.workTeam as unknown as typeof en.workTeam,
    inputs: ar.workInputs as unknown as typeof en.workInputs,
    files: ar.projects.files as unknown as typeof en.projects.files,
    estimates: ar.estimates as unknown as typeof en.estimates,
    approvals: ar.approvals as unknown as typeof en.approvals,
    shared: ar.shared as unknown as typeof en.shared,
  },
] as const;

/** A unique title per run, so the desktop and phone runs never meet. */
const unique = (label: string) =>
  `${label} ${Date.now().toString(36)}${Math.floor(Math.random() * 1e4)}`;

async function signIn(page: Page, subdomain: string, email: string) {
  await page.context().clearCookies();
  await page.goto(agencyUrl(subdomain, "/sign-in"));
  await page.locator("input[type=email]").fill(email);
  await page.locator("input[type=password]").fill(DEMO_PASSWORD);
  await page.locator("button[type=submit]").click();
  await expect(page).not.toHaveURL(/sign-in/);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
}

async function expectNoSideScroll(page: Page) {
  const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  expect(wide).toBeLessThanOrEqual(0);
}

async function expectBelow(lower: Locator, upper: Locator) {
  const [below, above] = [await lower.boundingBox(), await upper.boundingBox()];
  expect(below!.y).toBeGreaterThanOrEqual(above!.y + above!.height);
}

for (const language of LANGUAGES) {
  const { name, subdomain, client, m, form, team, inputs } = language;
  const { files, estimates, approvals, shared } = language;
  test.describe(`Content in ${name}`, () => {
    test("an editor on the team enters their estimate before starting work", async ({ page }) => {
      test.slow();
      const title = unique("Estimate");
      await signIn(page, subdomain, `director@${subdomain}.test`);
      await page.goto(agencyUrl(subdomain, "/content/new"));
      await page.getByRole("combobox", { name: m.form.client }).click();
      await page.getByRole("option", { name: m.form.publicClient }).click();
      await page.getByLabel(m.form.title, { exact: true }).fill(title);
      await page.getByRole("button", { name: shared.steps.next }).click();
      await page.getByRole("combobox", { name: team.add }).click();
      await page
        .getByRole("option", { name: subdomain === "acme" ? /Acme Director/ : /مدير بيتا/ })
        .click();
      await page.getByLabel(estimates.require).check();
      const mine = page.getByRole("group", { name: inputs.yourPart });
      const hours = mine.getByLabel(estimates.hours, { exact: true });
      await expect(hours).toHaveCount(0);
      await page.locator("[data-slot=person-status]").getByRole("combobox").click();
      await page.getByRole("option", { name: team.status.in_progress }).click();
      await page.getByRole("button", { name: form.saveDraft, exact: true }).click();
      await expect(mine.getByText(estimates.invalid)).toBeVisible();
      await hours.fill("2");
      await mine.getByLabel(estimates.minutes, { exact: true }).fill("30");
      await expect(mine.getByText(estimates.invalid)).toHaveCount(0);
      await expectNoViolations(page);
      await page.getByRole("button", { name: form.saveDraft, exact: true }).click();
      await page.getByRole("tab", { name: m.details.tabs.team }).click();
      const duration = formatEstimate(150, subdomain === "acme" ? "en" : "ar");
      await expect(page.getByText(duration, { exact: true })).toHaveCount(1);
      await page.reload();
      await expect(page.getByText(duration, { exact: true })).toHaveCount(1);
      await expect(page.getByText(team.status.in_progress, { exact: true })).toBeVisible();
      await expect(page.getByRole("tabpanel").getByRole("combobox")).toHaveCount(0);
      await page.getByRole("tab", { name: m.details.tabs.post }).click();
      const brief = page.getByRole("region", { name: m.details.brief });
      await expect(brief.getByText(estimates.total, { exact: true })).toBeVisible();
      await expect(brief.getByText(duration, { exact: true })).toBeVisible();
      await page.getByRole("button", { name: m.actionsFor.replace("{{name}}", title) }).click();
      await page.getByRole("menuitem", { name: m.delete.action }).click();
      const confirm = page.getByRole("alertdialog");
      await confirm.getByRole("textbox").fill("DELETE");
      await confirm.getByRole("button", { name: m.delete.action }).click();
      await expect(page).toHaveURL(/\/content$/);
    });
    test("a post goes from the form to the client's approval and is deleted", async ({ page }) => {
      // Three sign-ins, the form, the list and the post page: longer than the default allows.
      test.slow();
      const title = unique("Launch post");
      const teamNote = unique("Team only brief");

      await signIn(page, subdomain, `director@${subdomain}.test`);
      await page.goto(agencyUrl(subdomain, "/content/new"));
      await expect(page.getByRole("heading", { level: 1, name: m.form.newTitle })).toBeVisible();
      await expectNoViolations(page);
      await expectNoSideScroll(page);

      // Next checks the step first: without a title it stays here and says why.
      await page.getByRole("button", { name: shared.steps.next }).click();
      await expect(page.getByText(m.form.titleRequired)).toBeVisible();
      await expect(page.getByText(m.form.clientRequired)).toBeVisible();
      await expect(page.getByRole("heading", { level: 2, name: m.steps.team.title })).toBeHidden();

      // Saving does the same, and names the step to fix.
      await page.getByRole("button", { name: form.saveDraft, exact: true }).click();
      await expect(
        page.getByRole("alert").filter({ hasText: shared.steps.fix.split("{{")[0]!.trim() }),
      ).toBeVisible();
      await expect(page.getByText(m.form.titleRequired)).toBeVisible();

      const link = page.getByLabel(form.link, { exact: true });
      await link.fill("not a link");
      await link.blur();
      await expect(page.getByText(form.linkInvalid)).toBeVisible();
      await link.fill("https://example.com/launch");

      await page.getByRole("combobox", { name: m.form.client }).click();
      await page.getByRole("option", { name: client }).click();
      await page.getByLabel(m.form.title, { exact: true }).fill(title);
      await expect(page.getByText(m.form.titleRequired)).toBeHidden();
      await page.getByRole("textbox", { name: m.form.platform, exact: true }).fill("Threads");

      await page.getByRole("button", { name: shared.steps.next }).click();
      await expect(page.getByRole("heading", { level: 2, name: m.steps.team.title })).toBeVisible();
      // The author adds someone from the client's team and requests an estimate.
      await page.getByRole("combobox", { name: team.add }).click();
      await page.getByRole("option").first().click();
      await page.getByPlaceholder(team.assignmentNote).fill("Review artwork");
      await page.getByLabel(estimates.require).check();
      await page.getByLabel(form.notes, { exact: true }).fill(teamNote);
      // The team's own images sit beside its files, as on the post step.
      await page
        .getByLabel(files.addImages, { exact: true })
        .last()
        .setInputFiles({
          name: "moodboard.png",
          mimeType: "image/png",
          buffer: Buffer.from(PIXEL_PNG, "base64"),
        });
      await expect(
        page.getByRole("button", { name: files.removeNamed.replace("{{name}}", "moodboard.png") }),
      ).toBeVisible();
      await expectNoViolations(page);

      await page.getByRole("button", { name: shared.steps.next }).click();
      await page.getByRole("switch", { name: approvals.askOnSave }).click();
      await expectNoViolations(page);
      // One or the other: a post sent for approval isn't published by the same save.
      await expect(page.getByRole("button", { name: m.form.publish, exact: true })).toHaveCount(0);
      await page.getByRole("button", { name: form.saveAndAsk, exact: true }).click();

      // Saving opens the post's own page: the post first, the team behind its tab.
      await expect(page).toHaveURL(/\/content\/[0-9a-f-]{36}$/);
      const postUrl = new URL(page.url()).pathname;
      await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
      await expect(page.getByText("Threads").first()).toBeVisible();
      await expectNoViolations(page);
      await expectNoSideScroll(page);
      await expect(page.getByRole("region", { name: m.details.brief })).toContainText(teamNote);
      await page.getByRole("tab", { name: m.details.tabs.team }).click();
      await expect(page).toHaveURL(/tab=team/);
      await expect(page.getByText(teamNote)).toHaveCount(0);
      await expect(page.getByText(team.status.todo, { exact: true })).toBeVisible();
      const members = page.getByRole("region", { name: team.members });
      await expect(members.getByText("Review artwork")).toBeVisible();
      await expect(page.getByRole("list", { name: m.details.teamImages })).toBeVisible();
      await expectBelow(page.getByRole("region", { name: m.details.teamMedia }), members);
      await expectNoViolations(page);

      // The list finds it by title and opens it from its row.
      await page.goto(agencyUrl(subdomain, "/content"));
      await page.getByRole("searchbox").first().fill(title);
      // Cards by default; the table has the View link and the row's menu.
      await expect(page.getByRole("button", { name: title })).toBeVisible();
      await page.getByRole("button", { name: shared.view.list, exact: true }).click();
      await page.getByRole("button", { name: m.actionsFor.replace("{{name}}", title) }).click();
      await expect(page.getByRole("menuitem", { name: m.details.edit })).toBeVisible();
      await expect(page.getByRole("menuitem", { name: m.delete.action })).toBeVisible();
      await page.keyboard.press("Escape");
      const view = page.getByRole("link", { name: m.viewNamed.replace("{{name}}", title) });
      await expect(view).toBeVisible();
      await expectNoViolations(page);
      await expectNoSideScroll(page);
      await view.click();
      await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();

      // The client was asked, so the post stays with them.
      await page.goto(agencyUrl(subdomain, `${postUrl}/edit`));
      await expect(page.getByRole("combobox", { name: m.form.client })).toBeDisabled();
      await expect(page.getByText(m.form.clientLocked)).toBeVisible();
      await expectNoViolations(page);

      // The client sees the post and their review, never the team's part or its tabs.
      await signIn(page, subdomain, `client@${subdomain}.test`);
      await page.goto(agencyUrl(subdomain, postUrl));
      await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
      await expect(page.getByRole("tab")).toHaveCount(0);
      await expect(page.getByText(teamNote)).toHaveCount(0);
      await expect(page.getByRole("list", { name: m.details.teamImages })).toHaveCount(0);
      await expectNoViolations(page);
      await expectNoSideScroll(page);

      await page.getByRole("button", { name: approvals.answer.requestChanges }).click();
      await expect(page.getByText(approvals.answer.commentRequired)).toBeVisible();
      await page.getByRole("button", { name: approvals.answer.approve }).click();
      await expect(page.getByText(approvals.answer.approved)).toBeVisible();
      await expect(page.getByRole("heading", { name: approvals.answer.title })).toHaveCount(0);

      // The Director sees the answer in the history and removes the post.
      await signIn(page, subdomain, `director@${subdomain}.test`);
      await page.goto(agencyUrl(subdomain, postUrl));
      await page.getByRole("tab", { name: approvals.tab }).click();
      await expect(
        page.getByRole("tabpanel").getByText(approvals.outcome.approved.split("{{")[0]!.trim()),
      ).toBeVisible();
      await expectNoViolations(page);
      await page.getByRole("button", { name: m.actionsFor.replace("{{name}}", title) }).click();
      await page.getByRole("menuitem", { name: m.delete.action }).click();
      const confirm = page.getByRole("alertdialog");
      await confirm.getByRole("textbox").fill("DELETE");
      await confirm.getByRole("button", { name: m.delete.action }).click();
      await expect(page).toHaveURL(/\/content$/);
      await page.getByRole("searchbox").first().fill(title);
      await expect(page.getByText(m.empty.noMatch, { exact: true })).toBeVisible();
    });
  });
}
