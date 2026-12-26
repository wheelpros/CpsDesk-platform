/* A post is published on purpose, taken back on purpose, and approved as it stands. */
import ar from "../src/locales/ar/index";
import en from "../src/locales/en/index";
import { expectNoViolations } from "./support/accessibility";
import { agencyUrl, browseLikeAgencyVisitors, sessionFile } from "./support/environment";
import { expect, test, type Page } from "./support/fixtures";
import { expectFits, signIn, unique } from "./support/portal";

const LANGUAGES = [
  { name: "English", subdomain: "acme", clientName: "Northwind Trading", copy: en },
  {
    name: "Arabic",
    subdomain: "beta",
    clientName: "مطاعم الواحة",
    copy: ar as unknown as typeof en,
  },
] as const;

/** A draft for the client the demo client signs in for, made the way the form makes one. */
const draftFor = (page: Page, clientName: string, title: string) =>
  page.evaluate(
    async ([clientName, title]) => {
      const send = (path: string, method: string, body: object) =>
        fetch(path, {
          method,
          headers: { "content-type": "application/json" },
          body: JSON.stringify(body),
        });
      const { clients } = await (await fetch("/api/content/options")).json();
      const post = {
        title,
        clientId: clients.find((client: { name: string }) => client.name === clientName).id,
        platform: null,
        type: "social",
        shape: "square",
        caption: "<p>First words</p>",
        link: null,
        priority: "medium",
        dueDate: null,
        notes: null,
        date: null,
        time: null,
        publishNow: false,
        teammates: [],
      };
      const { id } = await (await send("/api/content", "POST", post)).json();
      return { id: id as string, post };
    },
    [clientName, title] as const,
  );

for (const { name, subdomain, clientName, copy } of LANGUAGES) {
  const { content: m, workForm: form, approvals } = copy;
  const button = (page: Page, label: string) =>
    page.getByRole("button", { name: label, exact: true });

  test.describe(`Publishing in ${name}`, () => {
    test.use({ storageState: sessionFile(subdomain) });

    test("a live post is taken back only after a question, and stays as a draft", async ({
      page,
    }) => {
      test.slow();
      await page.goto(agencyUrl(subdomain, "/content"));
      const title = unique("Publish");
      const { id } = await draftFor(page, clientName, title);
      const publishStep = () =>
        page
          .getByRole("navigation", { name: m.steps.label })
          .getByRole("button", { name: m.steps.publish.title });

      await page.goto(agencyUrl(subdomain, `/content/${id}/edit`));
      await publishStep().click();
      await button(page, m.form.publish).click();
      await expect(page).toHaveURL(new RegExp(`/content/${id}$`));

      await page.goto(agencyUrl(subdomain, `/content/${id}/edit`));
      await publishStep().click();
      await expect(button(page, form.saveChanges)).toBeVisible();
      await expect(button(page, form.saveDraft)).toHaveCount(0);
      await expectFits(page);
      await button(page, form.unpublish.action).click();
      const dialog = page.getByRole("alertdialog", { name: form.unpublish.title });
      await expect(dialog).toBeVisible();
      await expectNoViolations(page);
      await button(page, form.unpublish.action).last().click();

      await expect(page).toHaveURL(new RegExp(`/content/${id}$`));
      await expect(page.getByText(m.stage.draft, { exact: true }).first()).toBeVisible();
    });

    test("a client's answer never counts for a version they haven't seen", async ({
      page,
      browser,
    }) => {
      test.slow();
      await page.goto(agencyUrl(subdomain, "/content"));
      const { id, post } = await draftFor(page, clientName, unique("Review"));
      const change = (path: string, method: string, body: object) =>
        page.evaluate(
          async ([path, method, body]) => {
            const reply = await fetch(path, {
              method,
              headers: { "content-type": "application/json" },
              body,
            });
            return reply.status;
          },
          [path, method, JSON.stringify(body)] as const,
        );
      expect(await change(`/api/content/${id}/approval`, "POST", { note: null })).toBeLessThan(300);

      const visitor = await browser.newContext();
      await browseLikeAgencyVisitors(visitor);
      const client = await visitor.newPage();
      await signIn(client, subdomain, `client@${subdomain}.test`);
      await client.goto(agencyUrl(subdomain, `/content/${id}`));
      await expect(client.getByText("First words")).toBeVisible();

      const edited = { ...post, caption: "<p>Second words</p>", version: 1 };
      expect(await change(`/api/content/${id}`, "PATCH", edited)).toBe(200);

      await button(client, approvals.answer.approve).click();
      await expect(client.getByText(approvals.answer.revised)).toBeVisible();
      await expect(client.getByText("Second words")).toBeVisible();
      await expect(client.getByText(approvals.answer.updated.split("{{")[0]!.trim())).toBeVisible();
      await expectNoViolations(client);
      await expectFits(client);

      await button(client, approvals.answer.approve).click();
      await expect(client.getByText(approvals.answer.approved)).toBeVisible();
      await visitor.close();
    });
  });
}
