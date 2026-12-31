import type { Locator } from "@playwright/test";
import { expectNoViolations } from "../support/accessibility";
import { expect, test } from "../support/fixtures";
import { agencyUrl, latestEmailTo, linkIn } from "../support/environment";

const NEW_PASSWORD = "a-brand-new-passphrase";

// Each project resets its own account, so the one-email-a-minute limit never
// meets itself, and the test can run again: a reset needs no old password.
// Nothing else signs in as these owners, so the changed password trips no one.
const ACCOUNTS = {
  desktop: { subdomain: "acme", email: "blue-dune@acme.test" },
  phone: { subdomain: "beta", email: "falcon@beta.test" },
} as const;

const TEXT = {
  acme: {
    forgot: "Forgot password?",
    email: "Email",
    send: "Send reset link",
    sent: "Check your email",
    newPassword: "New password",
    confirm: "Confirm password",
    reset: "Reset password",
    changed: "Your password has been changed",
    password: "Password",
    signIn: "Log In",
    home: "Dashboard",
  },
  beta: {
    forgot: "نسيت كلمة المرور؟",
    email: "البريد الإلكتروني",
    send: "إرسال رابط إعادة التعيين",
    sent: "تحقق من بريدك الإلكتروني",
    newPassword: "كلمة المرور الجديدة",
    confirm: "تأكيد كلمة المرور",
    reset: "إعادة تعيين كلمة المرور",
    changed: "تم تغيير كلمة المرور",
    password: "كلمة المرور",
    signIn: "تسجيل الدخول",
    home: "لوحة التحكم",
  },
};

/** Only the show/hide button's side keeps room: right in English, left in Arabic. */
async function expectTypingStartsAtTheEdge(field: Locator) {
  const room = await field.evaluate((input) => {
    const { paddingLeft, paddingRight } = getComputedStyle(input);
    const isRtl = document.documentElement.dir === "rtl";
    const [start, end] = isRtl ? [paddingRight, paddingLeft] : [paddingLeft, paddingRight];
    return { start, end };
  });
  expect(room).toEqual({ start: "14px", end: "48px" });
}

test("forgot password, the emailed link, a new password, and signing in with it", async ({
  page,
  request,
}, testInfo) => {
  const { subdomain, email } = ACCOUNTS[testInfo.project.name as keyof typeof ACCOUNTS];
  const text = TEXT[subdomain];
  const asked = new Date(Date.now() - 1000);

  await page.goto(agencyUrl(subdomain, "/sign-in"));
  await page.getByLabel(text.email).fill(email);
  await page.getByRole("link", { name: text.forgot }).click();
  await expect(page).toHaveURL(/\/forgot-password$/);
  await expect(page.getByLabel(text.email)).toHaveValue(email);
  await page.getByRole("button", { name: text.send }).click();
  await expect(page.getByRole("heading", { name: text.sent })).toBeVisible();
  await expect(page.getByText(email)).toBeFocused();
  await expect(page.getByRole("button", { name: text.send })).toHaveCount(0);
  await expectNoViolations(page);

  const mail = await latestEmailTo(request, email, asked);
  await page.goto(linkIn(mail.text));
  await expectTypingStartsAtTheEdge(page.getByLabel(text.newPassword, { exact: true }));
  await page.getByLabel(text.newPassword, { exact: true }).fill(NEW_PASSWORD);
  await page.getByLabel(text.confirm, { exact: true }).fill(NEW_PASSWORD);
  await page.getByRole("button", { name: text.reset }).dblclick();

  await expect(page).toHaveURL(/\/sign-in\?notice=password-reset/);
  await expect(page.getByRole("status")).toContainText(text.changed);
  await page.getByLabel(text.email).fill(email);
  await page.getByLabel(text.password, { exact: true }).fill(NEW_PASSWORD);
  await page.getByRole("button", { name: text.signIn }).click();
  await expect(page.getByRole("heading", { name: text.home })).toBeVisible();
});

test("an unknown address gets the same answer as a real one", async ({ page }) => {
  await page.goto(agencyUrl("acme", "/forgot-password"));
  await page.getByLabel("Email").fill("nobody@acme.test");
  await page.getByRole("button", { name: "Send reset link" }).click();
  // The address is wrapped in bidi isolates so it reads correctly in Arabic.
  await expect(page.getByRole("main")).toContainText(
    /If \u2068?nobody@acme\.test\u2069? has an account here, a reset link is on its way\./,
  );
});

test("the link can be sent again after a minute, and to another address", async ({ page }) => {
  let sent = 0;
  await page.route("**/api/auth/password-reset", async (route) => {
    sent += 1;
    // Slow enough for a second click to land while the first is on its way.
    await new Promise((resolve) => setTimeout(resolve, 300));
    await route.fulfill({ status: 202 });
  });
  await page.clock.install();
  await page.goto(agencyUrl("acme", "/forgot-password"));
  await page.getByLabel("Email").fill("someone@acme.test");
  await page.getByRole("button", { name: "Send reset link" }).dblclick();
  await expect(page.getByRole("heading", { name: "Check your email" })).toBeVisible();
  expect(sent).toBe(1);

  await expect(page.getByRole("button", { name: /^Send again in \d+ s$/ })).toBeDisabled();
  // A second at a time, so the page can draw between ticks.
  for (let second = 0; second < 61; second++) await page.clock.runFor(1000);
  await page.getByRole("button", { name: "Send again", exact: true }).dblclick();
  await expect(page.getByRole("status")).toContainText("Only the link in the newest email works.");
  await expect(page.getByRole("button", { name: /^Send again in \d+ s$/ })).toBeDisabled();
  expect(sent).toBe(2);

  await page.getByRole("button", { name: "Use another email" }).click();
  await expect(page.getByLabel("Email")).toHaveValue("someone@acme.test");
  await expect(page.getByRole("button", { name: "Send reset link" })).toBeEnabled();
});

test("a used or made-up link says to ask for a new one", async ({ page }) => {
  await page.goto(agencyUrl("acme", `/reset-password#token=${"A".repeat(43)}`));
  await expect(page.getByText("This link has expired or has already been used.")).toBeVisible();
  await page.getByRole("link", { name: "Request a new link" }).click();
  await expect(page.getByRole("heading", { name: "Forgot password" })).toBeVisible();
});

test("a link with no token says so before anything is typed", async ({ page }) => {
  await page.goto(agencyUrl("beta", "/reset-password"));
  await expect(page.getByText("هذا الرابط ناقص")).toBeVisible();
});

test("correcting the first password clears the mismatch under the second", async ({ page }) => {
  await page.route("**/api/auth/password-reset/check", (route) => route.fulfill({ status: 204 }));
  await page.goto(agencyUrl("acme", `/reset-password#token=${"A".repeat(43)}`));
  const first = page.getByLabel("New password", { exact: true });
  await first.fill("a-first-passphrase");
  await page.getByLabel("Confirm password", { exact: true }).fill(NEW_PASSWORD);
  await page.getByRole("button", { name: "Reset password" }).click();
  await expect(page.getByRole("alert")).toHaveText("The two passwords don’t match.");
  await first.fill(NEW_PASSWORD);
  await expect(page.getByRole("alert")).toBeHidden();
});
