import AxeBuilder from "@axe-core/playwright";
import type { TestInfo } from "@playwright/test";
import ar from "../src/locales/ar.json" with { type: "json" };
import en from "../src/locales/en.json" with { type: "json" };
import { expect, test, type Page } from "./support/fixtures";
import { agencyUrl, DEMO_PASSWORD, latestEmailTo } from "./support/environment";

type Copy = typeof en.files;

const PDF = Buffer.from(
  "%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n" +
    "2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n" +
    "3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 200 200]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF",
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
const fill = (text: string, values: Record<string, string>) =>
  text.replace(/\{\{(\w+)\}\}/g, (_, key: string) => values[key] ?? "");

const LANGUAGES = [
  {
    name: "English",
    subdomain: "acme",
    m: en.files,
    nav: en.nav,
    shared: en.shared,
    confirm: "DELETE",
  },
  {
    name: "Arabic",
    subdomain: "beta",
    m: ar.files as unknown as Copy,
    nav: ar.nav,
    shared: ar.shared,
    confirm: "DELETE",
  },
] as const;

for (const { name, subdomain, m, nav, shared, confirm } of LANGUAGES) {
  const director = `director@${subdomain}.test`;
  const manager = `account-manager@${subdomain}.test`;
  const client = `client@${subdomain}.test`;

  const openFiles = async (page: Page, heading: string) => {
    await page.goto(agencyUrl(subdomain, "/files"));
    await expect(page.getByRole("heading", { level: 1, name: heading, exact: true })).toBeVisible();
  };
  /** Chooses files and leaves the upload pop-up open. */
  const choose = async (page: Page, files: { name: string; buffer?: Buffer }[]) => {
    const [chooser] = await Promise.all([
      page.waitForEvent("filechooser"),
      page.getByRole("button", { name: m.upload.action, exact: true }).click(),
    ]);
    await chooser.setFiles(
      files.map((file) => ({
        name: file.name,
        mimeType: "application/pdf",
        buffer: file.buffer ?? PDF,
      })),
    );
  };
  const uploadDialog = (page: Page) => page.getByRole("dialog", { name: m.upload.title });
  const upload = async (page: Page) => {
    const dialog = uploadDialog(page);
    await dialog
      .getByRole("button", { name: new RegExp(`^${m.upload.action}`) })
      .last()
      .click();
    await expect(dialog).toBeHidden();
  };
  const search = async (page: Page, text: string) => page.getByRole("searchbox").first().fill(text);
  const card = (page: Page, file: string) =>
    page
      .getByRole("listitem")
      .filter({ has: page.getByRole("button", { name: fill(m.open, { name: file }) }) });
  /** The client account of the demo client, as the Director's browser knows it. */
  const demoClient = (page: Page) =>
    page.evaluate(
      async (email) =>
        (await (await fetch(`/api/clients?search=${encodeURIComponent(email)}`)).json())
          .items[0] as {
          id: string;
          name: string;
        },
      client,
    );
  const pickClient = async (page: Page, clientName: string) => {
    const dialog = page.getByRole("dialog");
    await dialog.getByRole("combobox", { name: m.audience.clients }).click();
    await page.getByRole("option", { name: clientName }).first().click();
    await page.keyboard.press("Escape");
    await expect(
      dialog.getByRole("button", { name: fill(m.audience.remove, { name: clientName }) }),
    ).toBeVisible();
  };

  test.describe(`Files in ${name}`, () => {
    test("staff upload a private file, rename it, file it away and delete it", async ({
      page,
    }, info) => {
      const base = unique("Brief");
      await signIn(page, subdomain, manager);
      await openFiles(page, nav.files);
      await expectNoViolations(page);
      await expectNoSideScroll(page);

      await choose(page, [{ name: `${base}.pdf` }]);
      await expectNoViolations(page);
      await upload(page);
      await search(page, base);
      await expect(card(page, `${base}.pdf`)).toContainText(m.badge.private);

      const renamed = `${base} final.pdf`;
      await card(page, `${base}.pdf`)
        .getByRole("button", { name: fill(m.more, { name: `${base}.pdf` }) })
        .click();
      await page.getByRole("menuitem", { name: m.rename.action }).click();
      const rename = page.getByRole("dialog", { name: m.rename.title });
      await expect(rename.getByLabel(m.rename.label)).toHaveValue(base);
      await rename.getByLabel(m.rename.label).fill(`${base} final`);
      await expectNoViolations(page);
      await rename.getByRole("button", { name: shared.save }).click();
      await expect(card(page, renamed)).toBeVisible();

      const folder = unique("Folder");
      await search(page, "");
      if (isPhone(info)) await page.getByRole("button", { name: m.filters.label }).click();
      await page.getByRole("combobox", { name: m.filters.folder }).click();
      await page.getByRole("button", { name: m.folders.create }).click();
      await page
        .getByRole("dialog", { name: m.folders.create })
        .getByLabel(m.folders.name)
        .fill(folder);
      await page.getByRole("button", { name: m.folders.submit }).click();
      await expect(page.getByText(m.toast.folderCreated)).toBeVisible();
      if (isPhone(info)) await page.keyboard.press("Escape");
      await expect(page.getByText(m.empty.noMatch)).toBeVisible();
      await page.getByRole("button", { name: m.filters.clear }).last().click();

      await search(page, base);
      await card(page, renamed)
        .getByRole("button", { name: fill(m.more, { name: renamed }) })
        .click();
      await page.getByRole("menuitem", { name: m.move.action }).click();
      const move = page.getByRole("dialog", { name: m.move.title });
      await move.getByRole("combobox").click();
      await page.getByPlaceholder(m.folders.search).fill(folder);
      await page.getByRole("option", { name: folder }).click();
      await move.getByRole("button", { name: m.move.submit, exact: true }).click();
      await expect(card(page, renamed)).toContainText(folder);

      await card(page, renamed)
        .getByRole("button", { name: fill(m.more, { name: renamed }) })
        .click();
      await page.getByRole("menuitem", { name: m.delete.action, exact: true }).click();
      const remove = page.getByRole("alertdialog");
      const submit = remove.getByRole("button", { name: m.delete.submit });
      await expect(submit).toBeDisabled();
      await remove.getByRole("textbox").fill(confirm);
      await expectNoViolations(page);
      await submit.click();
      await expect(page.getByText(m.empty.noMatch)).toBeVisible();
    });

    test("a file shared with a client arrives once, is new until opened, and can be taken back", async ({
      page,
    }) => {
      const file = `${unique("Report")}.pdf`;
      const second = `${unique("Plan")}.pdf`;
      await signIn(page, subdomain, director);
      const account = await demoClient(page);
      await openFiles(page, nav.files);
      const before = new Date();
      await choose(page, [{ name: file }, { name: second }]);
      await pickClient(page, account.name);
      await upload(page);
      await search(page, file);
      await expect(card(page, file)).toContainText(account.name);
      const mail = await latestEmailTo(page.request, client, before);
      expect(mail.text).toContain("/files");
      expect(mail.text).not.toContain(file);

      await signIn(page, subdomain, client);
      await openFiles(page, m.client.title);
      await expectNoViolations(page);
      await expectNoSideScroll(page);
      await search(page, file);
      await expect(card(page, file)).toContainText(m.status.new);
      await expect(card(page, file).getByRole("button")).toHaveCount(1);
      await page.getByRole("button", { name: fill(m.open, { name: file }) }).click();
      const preview = page.getByRole("dialog");
      await expect(
        preview.getByRole("img", { name: fill(m.preview.page, { page: "1", total: "1" }) }),
      ).toBeVisible();
      await expectNoViolations(page);
      await page.keyboard.press("Escape");
      await expect(card(page, file)).not.toContainText(m.status.new);
      const [download] = await Promise.all([
        page.waitForEvent("download"),
        card(page, file)
          .getByRole("link", { name: fill(m.download, { name: file }) })
          .click(),
      ]);
      expect(download.suggestedFilename()).toBe(file);

      await signIn(page, subdomain, director);
      await page.goto(agencyUrl(subdomain, `/clients/${account.id}`));
      const panel = page.getByRole("region", { name: m.profile.title });
      await panel.getByRole("button", { name: fill(m.open, { name: file }) }).click();
      await page.getByRole("dialog").getByRole("button", { name: m.share.stop }).click();
      const stop = page.getByRole("alertdialog");
      await expectNoViolations(page);
      await stop.getByRole("button", { name: m.share.stop }).click();
      await expect(panel.getByRole("button", { name: fill(m.open, { name: file }) })).toBeHidden();

      await signIn(page, subdomain, client);
      await openFiles(page, m.client.title);
      await search(page, file);
      await expect(page.getByText(m.empty.noMatch)).toBeVisible();
    });

    test("a file for everyone reaches colleagues, who can only look and download", async ({
      page,
    }, info) => {
      const file = `${unique("Handbook")}.pdf`;
      await signIn(page, subdomain, manager);
      await openFiles(page, nav.files);
      await choose(page, [{ name: file }]);
      const dialog = uploadDialog(page);
      await dialog.getByRole("radio", { name: m.audience.people }).check();
      await expect(
        dialog.getByRole("button", { name: new RegExp(`^${m.upload.action}`) }).last(),
      ).toBeDisabled();
      await dialog.getByRole("radio", { name: m.audience.everyone }).check();
      await upload(page);
      await search(page, file);
      await expect(card(page, file)).toContainText(m.badge.everyone);

      await signIn(page, subdomain, director);
      await openFiles(page, nav.files);
      if (isPhone(info)) {
        await page.getByRole("button", { name: m.filters.label }).click();
        const filters = page.getByRole("dialog", { name: m.filters.label });
        await expectNoViolations(page);
        await filters.getByText(m.status.from_team, { exact: true }).click();
        await filters
          .getByRole("button")
          .filter({ hasText: /\d|^عرض/ })
          .last()
          .click();
      } else {
        await page.getByRole("combobox", { name: m.filters.status }).click();
        await page.getByRole("option", { name: m.status.from_team }).click();
      }
      await search(page, file);
      await expect(card(page, file)).toContainText(/\S/);
      await expect(
        card(page, file).getByRole("button", { name: fill(m.share.actionFor, { name: file }) }),
      ).toHaveCount(0);
      await expect(
        card(page, file).getByRole("button", { name: fill(m.more, { name: file }) }),
      ).toHaveCount(0);
      await expect(
        card(page, file).getByRole("link", { name: fill(m.download, { name: file }) }),
      ).toBeVisible();
      await expectNoViolations(page);
    });

    test("refuses a program dressed as a PDF and says why", async ({ page }) => {
      const file = `${unique("Invoice")}.pdf`;
      await signIn(page, subdomain, manager);
      await openFiles(page, nav.files);
      const exe = Buffer.concat([Buffer.from("MZ"), Buffer.alloc(300)]);
      await choose(page, [{ name: file, buffer: exe }]);
      await upload(page);
      const tray = page.getByRole("region", { name: m.tray.title });
      await expect(tray.getByRole("alert")).toHaveText(m.errors.type);
      await expectNoViolations(page);
      await tray.getByRole("button", { name: fill(m.tray.cancel, { name: file }) }).click();
      await expect(tray).toBeHidden();
    });

    test.describe("in the dark theme", () => {
      test.use({ colorScheme: "dark" });
      test("the page and its upload pop-up meet WCAG 2.1 AA", async ({ page }) => {
        await signIn(page, subdomain, manager);
        await openFiles(page, nav.files);
        await choose(page, [{ name: `${unique("Dark")}.pdf` }]);
        await uploadDialog(page).getByRole("radio", { name: m.audience.everyone }).check();
        await expectNoViolations(page);
        await upload(page);
        await expect(page.getByRole("list", { name: nav.files })).toBeVisible();
        await expectNoViolations(page);
      });
    });

    test("drops files anywhere on the page, and keeps the cards even", async ({ page }) => {
      const short = `${unique("A")}.pdf`;
      const long = `${unique("A very long name that could never fit on one card, whatever the screen")}.pdf`;
      await signIn(page, subdomain, manager);
      await openFiles(page, nav.files);
      const data = await page.evaluateHandle(
        (names) => {
          const transfer = new DataTransfer();
          for (const name of names) {
            transfer.items.add(new File(["%PDF-1.4\n%%EOF"], name, { type: "application/pdf" }));
          }
          return transfer;
        },
        [short, long],
      );
      const target = page.locator("main section").first();
      await target.dispatchEvent("dragenter", { dataTransfer: data });
      await expect(page.getByText(m.upload.drop)).toBeVisible();
      await target.dispatchEvent("drop", { dataTransfer: data });
      await upload(page);
      await expect(card(page, long)).toBeVisible();
      await expect(card(page, short)).toBeVisible();
      const bottoms = await Promise.all(
        [short, long].map(async (file) => {
          const box = await card(page, file).getByRole("link").boundingBox();
          return Math.round(box!.y + box!.height);
        }),
      );
      expect(bottoms[0]).toBe(bottoms[1]);
      await expectNoSideScroll(page);
    });
  });
}
