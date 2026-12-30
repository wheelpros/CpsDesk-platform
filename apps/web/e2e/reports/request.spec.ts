import { directorOf } from "../support/environment";
import { expectFits, fill, signIn, unique } from "../support/forms";
import { expect, test } from "../support/fixtures";
import { journeysIn, LANGUAGES } from "./support";

for (const language of LANGUAGES) {
  const { name, subdomain, m, shared } = language;
  const { activity, button, chooseStatus, field, next, open, pickPerson } = journeysIn(language);

  test.describe(`Requested reports in ${name}`, () => {
    test("a director asks for a report, sends it back once, then finishes and reopens it", async ({
      page,
    }) => {
      // Two people take turns over one report, with accessibility checks along the way.
      test.slow();
      const title = unique("Follow-ups");
      const director = directorOf(subdomain);
      const admin = `admin@${subdomain}.test`;

      // Details: moving on empty says what is missing.
      await signIn(page, subdomain, director);
      await open(page, "?tab=team");
      await page.getByRole("link", { name: m.request }).first().click();
      await next(page);
      await expect(page.getByText(m.form.titleRequired)).toBeVisible();
      await expect(page.getByText(m.form.peopleRequired)).toBeVisible();
      await expectFits(page);
      await field(page, m.form.title).fill(title);
      await pickPerson(page, m.form.addPerson, "admin");
      await next(page);

      // Activities: two of them, the second moved up.
      await next(page);
      await expect(page.getByText(m.activity.titleRequired)).toBeVisible();
      await field(page, m.activity.title).fill("Call clients");
      await button(page, m.activity.add).click();
      await field(page, m.activity.title).last().fill("Send prices");
      await button(page, fill(m.activity.moveUp, { number: 2 })).click();
      await expectFits(page);
      await next(page);

      // Preview, then send.
      await expect(page.getByRole("heading", { name: m.form.steps.preview.title })).toBeVisible();
      await expect(page.getByRole("listitem").filter({ hasText: "1Send prices" })).toBeVisible();
      await expectFits(page);
      await button(page, m.form.sendRequest).click();
      await expect(page).toHaveURL(/activity-reports\?tab=team/);

      // The person fills it in; every change saves by itself.
      await signIn(page, subdomain, admin);
      await open(page);
      await page.getByRole("link", { name: title }).click();
      await chooseStatus(page, m.work.done);
      await expect(page.getByRole("status").filter({ hasText: shared.saves.saved })).toBeVisible();
      await field(page, m.activity.outcome).fill("Sent to five clients");
      await button(page, m.details.next).click();
      await expect(page.getByRole("status").filter({ hasText: shared.saves.saved })).toBeVisible();
      await page.reload();
      await expect(page.getByText("Sent to five clients").first()).toBeVisible();
      await expectFits(page);

      // A challenge needs a priority before the report can go.
      await page.getByRole("tab", { name: m.details.tabs.endOfDay }).click();
      await field(page, m.day.challenges).fill("Two numbers are wrong");
      await button(page, m.send.action).click();
      await expect(page.getByText(m.day.priorityRequired).first()).toBeVisible();
      await button(page, m.day.level.high).click();
      await expectFits(page);
      await button(page, m.send.action).click();
      const dialog = page.getByRole("alertdialog");
      await expect(dialog.getByText("Call clients")).toBeVisible();
      await expect(dialog.getByText("Send prices")).toHaveCount(0);
      await dialog.getByRole("button", { name: m.send.action }).click();
      await expect(page.getByText(m.send.done)).toBeVisible();

      // The director sees it needs help, and sends one activity back.
      await signIn(page, subdomain, director);
      await open(page, "?tab=team");
      await page.getByRole("searchbox").fill(title);
      await expect(page.getByRole("link", { name: title })).toHaveCount(1);
      await expect(page.getByText(m.needsHelp).first()).toBeVisible();
      await expectFits(page);
      await page.getByRole("link", { name: title }).click();
      await activity(page, "Call clients").click();
      await button(page, m.review.needsChanges).last().click();
      await button(page, m.review.sendBack).click();
      await expect(page.getByText(m.review.feedbackRequired).first()).toBeVisible();
      await field(page, m.review.feedback).fill("Call the other three");
      await expectFits(page);
      await button(page, m.review.sendBack).click();
      await expect(page.getByText(m.stage.changes).first()).toBeVisible();

      // Only that activity opens again.
      await signIn(page, subdomain, admin);
      await open(page);
      await page.getByRole("link", { name: title }).click();
      await expect(page.getByText("Call the other three")).toBeVisible();
      await expect(page.getByRole("combobox", { name: m.activity.status })).toHaveCount(1);
      await chooseStatus(page, m.work.done);
      await expect(page.getByRole("status").filter({ hasText: shared.saves.saved })).toBeVisible();
      await expectFits(page);
      await button(page, m.send.again).click();
      await expect(page.getByText(m.send.done)).toBeVisible();

      // Reviewed, then reopened.
      await signIn(page, subdomain, director);
      await open(page, "?tab=team");
      await page.getByRole("searchbox").fill(title);
      await expect(page.getByRole("link", { name: title })).toHaveCount(1);
      await page.getByRole("link", { name: title }).click();
      await button(page, m.review.finish).click();
      await expect(page.getByText(m.stage.reviewed).first()).toBeVisible();
      await button(page, m.reopen.action).click();
      await page.getByRole("alertdialog").getByRole("button", { name: m.reopen.action }).click();
      await expect(page.getByText(m.reopen.done)).toBeVisible();
      await expect(button(page, m.review.finish)).toBeVisible();
      await page.getByRole("tab", { name: m.details.tabs.history }).click();
      await expectFits(page);
    });
  });
}
