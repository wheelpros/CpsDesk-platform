import ar from "../src/locales/ar/index";
import en from "../src/locales/en/index";
import { expectNoViolations } from "./support/accessibility";
import { agencyUrl, sessionFile } from "./support/environment";
import { expectHelpInside } from "./support/field-help";
import { expect, test } from "./support/fixtures";
import { expectNoSideScroll } from "./support/portal";
import { copy } from "./settings/settings-copy";
import { openSection } from "./settings/settings-pages";

for (const { lang, m } of [
  { lang: "en", m: en },
  { lang: "ar", m: ar as unknown as typeof en },
] as const) {
  const settings = copy[lang];
  const { subdomain } = settings;

  test.describe(`Help inside the fields, ${lang}`, () => {
    test.use({ locale: lang, storageState: sessionFile(subdomain) });

    test.beforeEach(async ({ page, isMobile }) => {
      // The narrowest phones in use leave the help the least room.
      if (isMobile) await page.setViewportSize({ width: 375, height: 812 });
    });

    test("the agency's details", async ({ page }) => {
      await openSection(page, settings, settings.general);
      const { fields, hints } = m.settings.company;
      for (const name of ["nameAr", "legalName", "supportEmail", "supportWhatsapp"] as const) {
        const field = page.getByLabel(fields[name], { exact: true });
        await expect(field).toBeVisible();
        await field.fill("");
        await expectHelpInside(field, hints[name]);
      }
      await expectNoViolations(page);
      await expectNoSideScroll(page);
    });

    test("inviting staff and adding a slide", async ({ page }) => {
      await openSection(page, settings, settings.staff);
      await page.getByRole("button", { name: settings.invite }).click();
      const { form } = m.settings.staff;
      await expectHelpInside(page.getByLabel(form.email, { exact: true }), form.emailHint);
      await expectNoViolations(page);

      await openSection(page, settings, settings.signIn);
      await page.getByRole("button", { name: settings.addSlide }).click();
      const { subtitleField, subtitleHint } = m.settings.slides;
      await expectHelpInside(page.getByLabel(subtitleField, { exact: true }), subtitleHint);
      await expectNoViolations(page);
    });

    test("inviting a client", async ({ page }) => {
      await page.goto(agencyUrl(subdomain, "/clients"));
      await page.getByRole("button", { name: m.clients.invite.open }).click();
      const { ownerEmail, emailHint } = m.clients.invite;
      await expectHelpInside(page.getByLabel(ownerEmail, { exact: true }), emailHint);
      await expectNoViolations(page);
    });

    test("sharing files with clients", async ({ page }) => {
      await page.goto(agencyUrl(subdomain, "/documents"));
      await page
        .locator("input[type=file]")
        .first()
        .setInputFiles({
          name: "brief.pdf",
          mimeType: "application/pdf",
          buffer: Buffer.from("%PDF-1.4"),
        });
      const { clients, clientsNote } = m.files.audience;
      await expectHelpInside(
        page.getByRole("combobox", { name: clients, exact: true }),
        clientsNote,
      );
      await expectNoViolations(page);
    });

    test("a project's members", async ({ page }) => {
      await page.goto(agencyUrl(subdomain, "/projects/new"));
      const { members, membersHint } = m.projects.form;
      await expectHelpInside(
        page.getByRole("combobox", { name: members, exact: true }),
        membersHint,
      );
      await expectNoViolations(page);
      await expectNoSideScroll(page);
    });
  });
}
