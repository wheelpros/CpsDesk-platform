import ar from "../../src/locales/ar/index";
import en from "../../src/locales/en/index";
import { expectNoViolations } from "../support/accessibility";
import { agencyUrl, sessionFile } from "../support/environment";
import { expect, test } from "../support/fixtures";
import { copy, LANGUAGES } from "./settings-copy";
import { emailFor, inviteStaff, openSection, uniqueName } from "./settings-pages";

for (const lang of LANGUAGES) {
  const m = copy[lang];
  const { settings, shared, roles } = lang === "en" ? en : (ar as unknown as typeof en);
  const { staff, staffChanges } = settings;
  test.describe(`Settings staff, ${lang}`, () => {
    test.use({ locale: lang, storageState: sessionFile(m.subdomain) });

    test("invites someone, finds them, then deactivates them", async ({ page }, info) => {
      const name = uniqueName("Staff", info.project.name);
      const email = emailFor(name, m.subdomain);
      await openSection(page, m, m.staff);
      await expect(page).toHaveTitle(new RegExp(m.staff));
      await expectNoViolations(page);

      await page.getByRole("button", { name: m.invite }).click();
      const dialog = page.getByRole("dialog");
      await dialog.getByRole("button", { name: m.send }).click();
      for (const missing of [staff.form.nameRequired, staff.form.emailRequired])
        await expect(dialog.getByText(missing)).toBeVisible();
      await expect(dialog.getByText(staff.form.roleRequired)).toBeVisible();
      await dialog.getByLabel(m.fullName).fill(name);
      await dialog.getByLabel(m.workEmail).fill(email);
      await dialog.getByRole("combobox", { name: staff.form.role, exact: true }).click();
      await page.getByRole("option", { name: roles.admin, exact: true }).click();
      await expectNoViolations(page);

      // Escape doesn't throw away what was typed.
      await page.keyboard.press("Escape");
      const question = page.getByRole("alertdialog", { name: shared.leaveForm.title });
      await question.getByRole("button", { name: shared.stay }).click();
      await dialog.getByRole("button", { name: m.send }).click();
      await expect(page.getByText(m.invited)).toBeVisible();

      await page.getByPlaceholder(m.search).fill(name);
      const row = page
        .locator("tr, li")
        .filter({ hasText: name })
        .filter({ hasText: m.invitedBadge });
      await expect(row.first()).toBeVisible();
      await page.getByRole("button", { name: m.actionsFor(name) }).click();
      await page.getByRole("menuitem", { name: m.deactivate }).click();
      const confirm = page.getByRole("alertdialog");
      await expect(confirm.getByText(staffChanges.handOver.nothing)).toBeVisible();
      await expectNoViolations(page);
      await confirm.getByRole("button", { name: m.deactivate }).click();
      await expect(page.getByText(m.deactivated)).toBeVisible();
    });

    test("keeps the filters in the address, and says when nobody matches", async ({
      page,
      isMobile,
    }) => {
      await page.goto(agencyUrl(m.subdomain, "/settings/staff?status=deactivated&q=nobody-at-all"));
      await expect(page.getByText(staff.noMatch)).toBeVisible();
      await expect(page.getByPlaceholder(m.search)).toHaveValue("nobody-at-all");
      if (isMobile) {
        await page.getByRole("button", { name: /1/ }).click();
        await expect(
          page.getByRole("radio", { name: staff.status.deactivated, exact: true }),
        ).toBeChecked();
        await expectNoViolations(page);
        return;
      }
      const filter = page.getByRole("combobox", { name: staff.filters.status, exact: true });
      await expect(filter).toHaveText(staff.status.deactivated);
      await filter.click();
      await page.getByRole("option", { name: staff.status.active, exact: true }).click();
      await expect(page).toHaveURL(/status=active/);
      // A page past the end of the list goes back to its last one.
      await page.goto(agencyUrl(m.subdomain, "/settings/staff?page=99"));
      await expect(page).not.toHaveURL(/page=99/);
      await expect(page.getByRole("row").nth(1)).toBeVisible();
    });

    test("corrects an email, changes a role and takes an invitation back", async ({
      page,
    }, info) => {
      const name = uniqueName("Typo", info.project.name);
      await page.goto(agencyUrl(m.subdomain, "/settings"));
      await inviteStaff(page, m.subdomain, name);
      await page.goto(agencyUrl(m.subdomain, `/settings/staff?q=${encodeURIComponent(name)}`));
      const actions = page.getByRole("button", { name: m.actionsFor(name) });
      const choose = async (item: string) => {
        await actions.click();
        await page.getByRole("menuitem", { name: item, exact: true }).click();
      };

      // Closing a window goes back to the button that opened it.
      await choose(staff.edit);
      const dialog = page.getByRole("dialog");
      await expect(dialog).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(actions).toBeFocused();

      await choose(staff.edit);
      await dialog.getByRole("combobox", { name: staff.form.role, exact: true }).click();
      await page.getByRole("option", { name: roles.super_admin, exact: true }).click();
      await expect(
        dialog.getByRole("heading", { name: staffChanges.roleChange.title }),
      ).toBeVisible();
      await expectNoViolations(page);
      await dialog.getByRole("button", { name: staff.save }).click();
      await expect(dialog).toBeHidden();
      await expect(page.locator("tr, li").filter({ hasText: name }).first()).toContainText(
        roles.super_admin,
      );

      await choose(staff.changeEmail);
      const email = dialog.getByLabel(staffChanges.email.label);
      await email.fill(emailFor(name, m.subdomain));
      await dialog.getByRole("button", { name: staffChanges.email.sendInvitation }).click();
      await expect(dialog.getByText(staffChanges.email.same)).toBeVisible();
      await expectNoViolations(page);
      const corrected = emailFor(`${name} fixed`, m.subdomain);
      await email.fill(corrected);
      await dialog.getByRole("button", { name: staffChanges.email.sendInvitation }).click();
      await expect(dialog).toBeHidden();
      await expect(page.getByText(corrected, { exact: true }).first()).toBeVisible();

      await choose(staffChanges.cancelInvitation.action);
      await expectNoViolations(page);
      await page
        .getByRole("alertdialog")
        .getByRole("button", { name: staffChanges.cancelInvitation.action })
        .click();
      await expect(page.getByText(staff.noMatch)).toBeVisible();
      await expect(page.locator("#main-content")).toBeFocused();
    });
  });
}
