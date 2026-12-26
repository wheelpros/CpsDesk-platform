import type { Page } from "@playwright/test";
import { expect, test } from "../support/fixtures";
import {
  agencyUrl,
  browseLikeAgencyVisitors,
  latestEmailTo,
  linkIn,
  sessionFile,
} from "../support/environment";
import { expectNoViolations } from "../support/accessibility";

// Desktop accepts Acme's invitation in English, phone accepts Beta's in Arabic.
const CASES = {
  desktop: {
    subdomain: "acme",
    lede: "Acme Director invited you to Acme Agency.",
    name: "Your name",
    password: "Create a password",
    longEnough: "Long enough.",
    join: "Join the team",
    home: "Dashboard",
  },
  phone: {
    subdomain: "beta",
    lede: "دعاك مدير بيتا إلى استوديو بيتا.",
    name: "اسمك",
    password: "أنشئ كلمة مرور",
    longEnough: "الطول كافٍ.",
    join: "الانضمام إلى الفريق",
    home: "لوحة التحكم",
  },
} as const;

test("an invited person sets their name and password from the email and lands signed in", async ({
  browser,
  request,
}, testInfo) => {
  const text = CASES[testInfo.project.name as keyof typeof CASES];
  const email = `new-hire@${text.subdomain}.test`;
  const sent = new Date(Date.now() - 1000);

  const director = await browser.newContext({ storageState: sessionFile(text.subdomain) });
  await browseLikeAgencyVisitors(director);
  const directorPage = await director.newPage();
  await directorPage.goto(agencyUrl(text.subdomain, "/"));
  const status = await directorPage.evaluate(async (to) => {
    const found = await fetch(`/api/settings/staff?search=${encodeURIComponent(to)}`);
    const [invitee] = (await found.json()).items;
    return (await fetch(`/api/settings/staff/${invitee.id}/invitation`, { method: "POST" })).status;
  }, email);
  expect(status).toBe(204);
  await director.close();

  const invitee = await browser.newContext({ ...testInfo.project.use, storageState: undefined });
  await browseLikeAgencyVisitors(invitee);
  const page = await invitee.newPage();
  const mail = await latestEmailTo(request, email, sent);
  await page.goto(linkIn(mail.text));
  await expect(page.getByText(text.lede)).toBeVisible();
  await expect(page.getByText(email)).toBeVisible();
  await page.getByLabel(text.name).fill("Nadia");
  await page.getByLabel(text.password, { exact: true }).fill("my-first-passphrase");
  await expect(page.getByText(text.longEnough)).toBeVisible();
  await page.getByRole("button", { name: text.join }).click();
  await expect(page.getByRole("heading", { name: text.home })).toBeVisible();
  await invitee.close();
});

const LINK = `/accept-invitation#token=${"A".repeat(43)}`;
const INVITATION = { email: "nadia@acme.test", name: "Nadia", invitedBy: null };

/** Answers the link check as a live invitation would, so a test can look at the form alone. */
const withLiveInvitation = (page: Page) =>
  page.route("**/api/invitations/check", (route) => route.fulfill({ json: INVITATION }));

test("an invitation that no longer works says who can send a new one", async ({ page }) => {
  await page.goto(agencyUrl("acme", LINK));
  await expect(page.getByRole("heading", { name: "Join Acme Agency" })).toBeVisible();
  await expect(page.getByText("Ask the person who invited you")).toBeVisible();
});

test("a link without its token says so instead of showing a form", async ({ page }) => {
  await page.goto(agencyUrl("acme", "/accept-invitation"));
  await expect(page).toHaveTitle(/^\u2068Join Acme Agency\u2069$/);
  await expect(page.getByText("This link is missing part of its address.")).toBeVisible();
});

test("a failed check offers another try, which opens the form", async ({ page }) => {
  await page.route("**/api/invitations/check", (route) => route.abort());
  await page.goto(agencyUrl("acme", LINK));
  await expect(page.getByRole("alert")).toContainText("Couldn’t reach the server.");

  await page.unroute("**/api/invitations/check");
  await withLiveInvitation(page);
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByLabel("Your name")).toHaveValue("Nadia");
});

test("an invitation used while the form was open replaces the form", async ({ page }) => {
  await withLiveInvitation(page);
  await page.goto(agencyUrl("acme", LINK));
  await page.getByLabel("Create a password").fill("my-first-passphrase");
  await page.getByRole("button", { name: "Join the team" }).click();
  await expect(page.getByRole("alert")).toContainText("already been used");
  await expect(page.getByLabel("Create a password")).toBeHidden();
  await expect(page.getByRole("link", { name: "Go to sign in" })).toBeVisible();
});

test("a short password is refused and the message goes once it is corrected", async ({ page }) => {
  await withLiveInvitation(page);
  await page.goto(agencyUrl("acme", LINK));
  const password = page.getByLabel("Create a password");
  await password.fill("short");
  await page.getByRole("button", { name: "Join the team" }).click();
  await expect(page.getByRole("alert")).toHaveText("Use at least 12 characters.");
  await expect(password).toBeFocused();
  await password.pressSequentially("er-passphrase");
  await expect(page.getByRole("alert")).toBeHidden();
  await expect(page.getByText("Long enough.")).toBeVisible();
});

for (const subdomain of ["acme", "beta"]) {
  for (const colorScheme of ["light", "dark"] as const) {
    test(`${subdomain}'s invitation form in ${colorScheme} fits and meets WCAG 2.1 AA`, async ({
      page,
    }) => {
      await page.emulateMedia({ colorScheme });
      await withLiveInvitation(page);
      await page.goto(agencyUrl(subdomain, LINK));
      await expect(page.locator("form")).toBeVisible();
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);
      await expectNoViolations(page);
    });
  }
}
