import ar from "../../src/locales/ar/auth-two-step.json" with { type: "json" };
import en from "../../src/locales/en/auth-two-step.json" with { type: "json" };
import { DEMO_PASSWORD, latestEmailTo } from "../support/environment";
import { expect, test, type Page } from "../support/fixtures";
import { expectFits, fill } from "../support/portal";
import { appCode, directorPage, forgetTwoStep, startSignIn, twoStepUrl } from "../support/two-step";

// Desktop goes through it at Acme in English, phone at Beta in Arabic.
const CASES = {
  desktop: { subdomain: "acme", text: en.twoStep, client: "blue-dune@acme.test", dark: false },
  phone: { subdomain: "beta", text: ar.twoStep, client: "falcon@beta.test", dark: true },
};
const caseOf = (project: string) => CASES[project as keyof typeof CASES];
type Text = (typeof CASES)["desktop"]["text"];

const codeField = (page: Page) => page.locator("input[autocomplete=one-time-code]");
const submit = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true }).click();

async function savedCodes(page: Page, text: Text) {
  await expect(page.getByRole("heading", { name: text.codesTitle })).toBeVisible();
  const codes = page.getByRole("list", { name: text.codesLabel }).getByRole("listitem");
  await expect(codes).toHaveCount(10);
  return codes.allTextContents();
}

/** Both ways offered, the app first, chosen and recommended in words a screen reader gets too. */
async function expectAppRecommended(page: Page, text: Text) {
  const choices = page.getByRole("radio");
  await expect(choices).toHaveCount(2);
  await expect(choices.first()).toBeChecked();
  await expect(choices.first()).toHaveAccessibleName(
    new RegExp(`^${text.method.app}\\s*${text.recommended}`),
  );
  await expect(choices.last()).toHaveAccessibleName(new RegExp(`^${text.method.email}`));
  await expect(page.getByText(text.recommended, { exact: true })).toHaveCount(1);
}

test("staff set up an app, then need its code, a recovery code or a trusted device", async ({
  browser,
  page,
}, info) => {
  // A whole journey, with an accessibility check on every page.
  test.slow();
  const { subdomain, text, dark } = caseOf(info.project.name);
  const email = `super-admin@${subdomain}.test`;
  const director = await directorPage(browser, subdomain, info.project.use);
  await forgetTwoStep(director, subdomain, "/api/settings/staff", email);
  if (dark) await page.emulateMedia({ colorScheme: "dark" });

  await startSignIn(page, subdomain, email, "/sign-in?redirect=/profile");
  await expect(page.getByRole("heading", { name: text.setupTitle })).toBeVisible();
  await expect(page.getByRole("img", { name: text.qrLabel })).toBeVisible();
  await expectAppRecommended(page, text);
  await expectFits(page);
  const key = await page.getByText(/^([A-Z2-7]{4} ){7}[A-Z2-7]{4}$/).textContent();

  await submit(page, text.turnOn);
  await expect(page.getByText(text.codeInvalid)).toBeVisible();
  await codeField(page).fill("000000");
  await submit(page, text.turnOn);
  await expect(page.getByText(text.wrongCode)).toBeVisible();
  await codeField(page).fill(appCode(key!, -1));
  await submit(page, text.turnOn);
  const codes = await savedCodes(page, text);
  await expectFits(page);
  await submit(page, text.saved);
  await expect(page).toHaveURL(twoStepUrl(subdomain, "/profile"));
  await expect(page.getByText(text.profile.app)).toBeVisible();

  await page.context().clearCookies();
  await startSignIn(page, subdomain, email);
  await expect(page.getByRole("heading", { name: text.verifyTitle })).toBeVisible();
  await expectFits(page);
  await submit(page, text.useRecovery);
  await page.getByLabel(text.recoveryCode).fill(codes[0]!);
  await page.getByLabel(fill(text.trust, { days: 30 })).check();
  await submit(page, text.continue);
  await expect(page).toHaveURL(twoStepUrl(subdomain));

  await page.evaluate(() => fetch("/api/auth/sign-out", { method: "POST" }));
  await page.goto(twoStepUrl(subdomain, "/sign-in"));
  await page.locator("input[type=email]").fill(email);
  await page.locator("input[type=password]").fill(DEMO_PASSWORD);
  await page.locator("button[type=submit]").click();
  await expect(page).toHaveURL(twoStepUrl(subdomain));

  await test.step("the Director resets it", async () => {
    await director.goto(twoStepUrl(subdomain, "/settings/staff"));
    const row = director
      .getByRole("listitem")
      .or(director.getByRole("row"))
      .filter({ hasText: email });
    await row.locator("button[aria-haspopup=menu]").click();
    await director.getByRole("menuitem", { name: text.reset.action }).click();
    await expect(director.getByRole("alertdialog")).toContainText(text.reset.body);
    await expectFits(director);
    await submit(director, text.reset.action);
    await expect(director.locator("[data-sonner-toast]")).toBeVisible();
    await page.goto(twoStepUrl(subdomain, "/profile"));
    await expect(page).toHaveURL(/sign-in/);
  });
  await director.context().close();
});

test("a client chooses codes by email, and changes to an app on their Profile", async ({
  browser,
  page,
  request,
}, info) => {
  test.slow();
  const { subdomain, text, client } = caseOf(info.project.name);
  const director = await directorPage(browser, subdomain, info.project.use);
  await director.goto(twoStepUrl(subdomain));
  const profile = await director.evaluate(async (email) => {
    const { items } = await (await fetch("/api/clients")).json();
    const { id } = items.find((item: { ownerEmail: string }) => item.ownerEmail === email);
    return `/api/clients/${id}`;
  }, client);
  await forgetTwoStep(director, subdomain, profile, client);

  const sent = new Date(Date.now() - 1000);
  await startSignIn(page, subdomain, client);
  await page.getByRole("radio", { name: text.method.email }).check();
  await submit(page, text.sendCode);
  await expect(codeField(page)).toBeVisible();
  await expectFits(page);
  const mail = await latestEmailTo(request, client, sent);
  await codeField(page).fill(/^\d{6}$/m.exec(mail.text)![0]);
  await submit(page, text.turnOn);
  const [recoveryCode] = await savedCodes(page, text);
  await submit(page, text.saved);
  await expect(page).toHaveURL(twoStepUrl(subdomain));

  await page.goto(twoStepUrl(subdomain, "/profile"));
  await expect(page.getByText(text.profile.email)).toBeVisible();
  await expectFits(page);
  await submit(page, text.profile.replace);
  await expectFits(page);
  await submit(page, text.useRecovery);
  await page.getByLabel(text.recoveryCode).fill(recoveryCode!);
  await submit(page, text.continue);
  await expect(page.getByRole("heading", { name: text.setupTitle })).toBeVisible();
  await expectAppRecommended(page, text);
  await expectFits(page);
  const key = await page.getByText(/^([A-Z2-7]{4} ){7}[A-Z2-7]{4}$/).textContent();
  await codeField(page).fill(appCode(key!, -1));
  await submit(page, text.turnOn);
  await savedCodes(page, text);
  await submit(page, text.saved);
  await expect(page.getByText(text.profile.app)).toBeVisible();

  await submit(page, text.profile.renew);
  await codeField(page).fill(appCode(key!));
  await submit(page, text.continue);
  await savedCodes(page, text);
  await submit(page, text.saved);
  await expect(page.getByRole("dialog")).toHaveCount(0);

  await test.step("the Director resets it from the client's profile", async () => {
    await director.goto(twoStepUrl(subdomain, profile.replace("/api", "")));
    await director.getByRole("listitem").filter({ hasText: client }).getByRole("button").click();
    await submit(director, text.reset.action);
    await submit(director, text.reset.action);
    await expect(director.locator("[data-sonner-toast]")).toBeVisible();
    await page.reload();
    await expect(page).toHaveURL(/sign-in/);
  });
  await director.context().close();
});

test("staff choose codes by email, and the Director is only offered the app", async ({
  browser,
  page,
  request,
}, info) => {
  test.slow();
  const { subdomain, text } = caseOf(info.project.name);
  const email = `admin@${subdomain}.test`;
  const director = await directorPage(browser, subdomain, info.project.use);
  await forgetTwoStep(director, subdomain, "/api/settings/staff", email);

  const sent = new Date(Date.now() - 1000);
  await startSignIn(page, subdomain, email);
  await expectAppRecommended(page, text);
  await page.getByRole("radio", { name: text.method.email }).check();
  await submit(page, text.sendCode);
  await expect(codeField(page)).toBeVisible();
  await expectFits(page);
  const mail = await latestEmailTo(request, email, sent);
  await codeField(page).fill(/^\d{6}$/m.exec(mail.text)![0]);
  await submit(page, text.turnOn);
  const [recoveryCode] = await savedCodes(page, text);
  await submit(page, text.saved);

  await page.goto(twoStepUrl(subdomain, "/profile"));
  await expect(page.getByText(text.profile.email)).toBeVisible();
  await submit(page, text.profile.replace);
  await submit(page, text.useRecovery);
  await page.getByLabel(text.recoveryCode).fill(recoveryCode!);
  await submit(page, text.continue);
  await expect(page.getByRole("heading", { name: text.setupTitle })).toBeVisible();
  await expectAppRecommended(page, text);

  await test.step("the Director", async () => {
    await page.context().clearCookies();
    await startSignIn(page, subdomain, `director@${subdomain}.test`);
    await expect(page.getByRole("heading", { name: text.setupTitle })).toBeVisible();
    await expect(page.getByRole("img", { name: text.qrLabel })).toBeVisible();
    await expect(page.getByRole("radio")).toHaveCount(0);
    await expect(page.getByText(text.recommended, { exact: true })).toHaveCount(0);
    await expectFits(page);
  });
  await director.context().close();
});

test("the page without a waiting sign-in leads back to sign in", async ({ page }, info) => {
  const { subdomain, text } = caseOf(info.project.name);
  await page.goto(twoStepUrl(subdomain, "/two-step"));
  await expect(page.getByText(text.ranOut)).toBeVisible();
  await expectFits(page);
  await page.locator("main nav a").click();
  await expect(page).toHaveURL(/sign-in/);
});
