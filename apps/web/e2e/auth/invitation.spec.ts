import { expect, test } from "../support/fixtures";
import {
  agencyUrl,
  browseLikeAgencyVisitors,
  latestEmailTo,
  linkIn,
  sessionFile,
} from "../support/environment";

// Desktop accepts Acme's invitation in English, phone accepts Beta's in Arabic.
const CASES = {
  desktop: {
    subdomain: "acme",
    lede: "Acme Director invited you to Acme Agency.",
    name: "Your name",
    newPassword: "New password",
    confirm: "Confirm password",
    join: "Join the team",
    home: "Dashboard",
  },
  phone: {
    subdomain: "beta",
    lede: "دعاك مدير بيتا إلى استوديو بيتا.",
    name: "اسمك",
    newPassword: "كلمة المرور الجديدة",
    confirm: "تأكيد كلمة المرور",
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
  const status = await directorPage.evaluate(
    async (to) =>
      (
        await fetch("/api/invitations", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ email: to }),
        })
      ).status,
    email,
  );
  expect(status).toBe(202);
  await director.close();

  const invitee = await browser.newContext({ ...testInfo.project.use, storageState: undefined });
  await browseLikeAgencyVisitors(invitee);
  const page = await invitee.newPage();
  const mail = await latestEmailTo(request, email, sent);
  await page.goto(linkIn(mail.text));
  await expect(page.getByText(text.lede)).toBeVisible();
  await expect(page.locator("input[readonly]")).toHaveValue(email);
  await page.getByLabel(text.name).fill("Nadia");
  await page.getByLabel(text.newPassword, { exact: true }).fill("my-first-passphrase");
  await page.getByLabel(text.confirm, { exact: true }).fill("my-first-passphrase");
  await page.getByRole("button", { name: text.join }).click();
  await expect(page.getByRole("heading", { name: text.home })).toBeVisible();
  await invitee.close();
});

test("an invitation that no longer works says who can send a new one", async ({ page }) => {
  await page.goto(agencyUrl("acme", `/accept-invitation#token=${"A".repeat(43)}`));
  await expect(page.getByRole("heading", { name: "Join Acme Agency" })).toBeVisible();
  await expect(page.getByText("Ask the person who invited you")).toBeVisible();
});

test("a link without its token says so instead of showing a form", async ({ page }) => {
  await page.goto(agencyUrl("acme", "/accept-invitation"));
  await expect(page).toHaveTitle(/^\u2068Join Acme Agency\u2069$/);
  await expect(page.getByText("This link is missing part of its address.")).toBeVisible();
});
