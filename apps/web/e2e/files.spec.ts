import { expect, test } from "./support/fixtures";
import { agencyUrl, latestEmailTo } from "./support/environment";
import { expectNoViolations } from "./support/accessibility";
import { expectNoSideScroll, fill, isPhone, rowAction, signIn, unique } from "./support/portal";
import { fileJourneys, LANGUAGES } from "./support/files";

for (const language of LANGUAGES) {
  const { name, subdomain, m, documents, shared, confirm } = language;
  const {
    director,
    manager,
    client,
    openFiles,
    choose,
    uploadDialog,
    upload,
    search,
    card,
    demoClient,
    pickClient,
  } = fileJourneys(language);

  test.describe(`Files in ${name}`, () => {
    test("staff upload a private file, rename it, file it away and delete it", async ({
      page,
    }, info) => {
      const base = unique("Brief");
      await signIn(page, subdomain, manager);
      await openFiles(page);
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
      await rowAction(page, m.rename.action).click();
      const rename = page.getByRole("dialog", { name: m.rename.title });
      await expect(rename.getByLabel(m.rename.label)).toHaveValue(base);
      await rename.getByLabel(m.rename.label).fill(`${base} final`);
      await expectNoViolations(page);
      await rename.getByRole("button", { name: shared.save }).click();
      await expect(card(page, renamed)).toBeVisible();

      const folder = unique("Folder");
      const createFolder = async () => {
        if (isPhone(info)) await page.getByRole("button", { name: shared.filters.label }).click();
        await page.getByRole("combobox", { name: m.filters.folder }).click();
        await page.getByRole("button", { name: m.folders.create }).click();
        await page
          .getByRole("dialog", { name: m.folders.create })
          .getByLabel(m.folders.name)
          .fill(folder);
        await page.getByRole("button", { name: m.folders.submit }).click();
      };
      await openFiles(page);
      await createFolder();
      await expect(page.getByText(m.toast.folderCreated)).toBeVisible();
      if (isPhone(info)) await page.keyboard.press("Escape");
      await expect(page.getByText(m.empty.folder)).toBeVisible();
      await expectNoViolations(page);

      await openFiles(page);
      await createFolder();
      await expect(page.getByText(m.errors.folderExists)).toBeVisible();
      await openFiles(page);

      await search(page, base);
      await card(page, renamed)
        .getByRole("button", { name: fill(m.more, { name: renamed }) })
        .click();
      await rowAction(page, m.move.action).click();
      const move = page.getByRole("dialog", { name: m.move.title });
      await move.getByRole("combobox").click();
      await page.getByPlaceholder(m.folders.search).fill(folder);
      await page.getByRole("option", { name: folder }).click();
      await move.getByRole("button", { name: m.move.submit, exact: true }).click();
      await expect(card(page, renamed)).toContainText(folder);

      await card(page, renamed)
        .getByRole("button", { name: fill(m.more, { name: renamed }) })
        .click();
      await rowAction(page, m.delete.action).click();
      const remove = page.getByRole("alertdialog");
      const submit = remove.getByRole("button", { name: m.delete.submit });
      await expect(submit).toBeDisabled();
      await remove.getByRole("textbox").fill(confirm);
      await expectNoViolations(page);
      await submit.click();
      await expect(page.getByText(shared.filters.noMatch)).toBeVisible();
    });

    test("a file shared with a client arrives once, is new until opened, and can be taken back", async ({
      page,
    }) => {
      const file = `${unique("Report")}.pdf`;
      const second = `${unique("Plan")}.pdf`;
      await signIn(page, subdomain, director);
      const account = await demoClient(page);
      await openFiles(page);
      const before = new Date();
      await choose(page, [{ name: file }, { name: second }]);
      await pickClient(page, account.name);
      await upload(page);
      await search(page, file);
      await expect(card(page, file)).toContainText(account.name);
      const mail = await latestEmailTo(page.request, client, before);
      expect(mail.text).toContain("/documents");
      expect(mail.text).not.toContain(file);

      await signIn(page, subdomain, client);
      await openFiles(page);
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
      await openFiles(page);
      await search(page, file);
      await expect(page.getByText(shared.filters.noMatch)).toBeVisible();
    });

    test("a file for everyone reaches colleagues, who can only look and download", async ({
      page,
    }, info) => {
      const file = `${unique("Handbook")}.pdf`;
      await signIn(page, subdomain, manager);
      await openFiles(page);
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
      await openFiles(page);
      if (isPhone(info)) {
        await page.getByRole("button", { name: shared.filters.label }).click();
        const filters = page.getByRole("dialog", { name: shared.filters.label });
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
      await expectNoViolations(page);
      await card(page, file)
        .getByRole("button", { name: fill(m.more, { name: file }) })
        .click();
      await expect(rowAction(page, m.openShort)).toBeVisible();
      await expect(rowAction(page, m.rename.action)).toHaveCount(0);
      await expect(rowAction(page, m.delete.action)).toHaveCount(0);
    });

    test("refuses a program dressed as a PDF and says why", async ({ page }) => {
      const file = `${unique("Invoice")}.pdf`;
      await signIn(page, subdomain, manager);
      await openFiles(page);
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
        await openFiles(page);
        const file = `${unique("Dark")}.pdf`;
        await choose(page, [{ name: file }]);
        await uploadDialog(page).getByRole("radio", { name: m.audience.everyone }).check();
        await expectNoViolations(page);
        await upload(page);
        // A previous upload may already have populated the list. Wait for this upload
        // and the end of its toast transition before measuring contrast.
        await expect(
          page.getByRole("list", { name: documents.tabs.files, exact: true }),
        ).toBeVisible();
        await expect(card(page, file)).toContainText(m.badge.everyone);
        const toast = page.locator("[data-sonner-toast]").filter({ hasText: m.toast.uploaded_one });
        await expect(toast).toHaveCSS("opacity", "1");
        await expectNoViolations(page);
      });
    });

    test("drops files anywhere on the page, and keeps the cards even", async ({ page }) => {
      const batch = unique("Dropped");
      const short = `${batch}.pdf`;
      const long = `${batch} with a very long name that could never fit on one card.pdf`;
      await signIn(page, subdomain, manager);
      await openFiles(page);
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
      // Only these two, side by side, whatever else is uploaded meanwhile.
      await search(page, batch);
      await expect(page.getByRole("button", { name: fill(m.more, { name: "" }) })).toHaveCount(2);
      const bottoms = await Promise.all(
        [short, long].map(async (file) => {
          const menu = card(page, file).getByRole("button", { name: fill(m.more, { name: file }) });
          const box = await menu.boundingBox();
          return Math.round(box!.y + box!.height);
        }),
      );
      expect(bottoms[0]).toBe(bottoms[1]);
      await expectNoSideScroll(page);
    });
  });
}
