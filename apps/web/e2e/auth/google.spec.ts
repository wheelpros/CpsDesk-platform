import type { Page } from "@playwright/test";
import { expect, test } from "../support/fixtures";
import { agencyUrl } from "../support/environment";
import { expectNoViolations } from "../support/accessibility";

// Google itself isn't reachable from here, so its answers are simulated. The API
// tests cover the round trip.
const LINK = `/accept-invitation#token=${"A".repeat(43)}`;
const NEWCOMER = { email: "huda@gmail.com", name: "Huda Ali", isWaiting: false };
const expired = { status: 410, json: { error: { code: "gone", message: "Expired" } } };

/** The test server has no Google settings, so the agency's answer gains the button here. */
test.beforeEach(({ page }) =>
  page.addInitScript(() => {
    const original = window.fetch;
    window.fetch = async (input, init) => {
      const response = await original(input, init);
      if (!response.url.endsWith("/api/agency")) return response;
      return Response.json({ ...(await response.json()), signInMethods: ["password", "google"] });
    };
  }),
);

const withNewcomer = (page: Page, newcomer = NEWCOMER) =>
  page.route("**/api/sign-up/google", (route) =>
    route.request().method() === "GET"
      ? route.fulfill({ json: newcomer })
      : route.fulfill({ status: 202 }),
  );

const withInvitation = (page: Page) =>
  page.route("**/api/invitations/check", (route) =>
    route.fulfill({ json: { email: "nadia@acme.test", name: "Nadia", invitedBy: null } }),
  );

test("the Register form offers Google too", async ({ page }) => {
  await page.goto(agencyUrl("acme", "/sign-up"));
  await expect(page.getByRole("link", { name: "Continue with Google" })).toHaveAttribute(
    "href",
    "/api/auth/google/start",
  );
});

test("a newcomer only adds their company", async ({ page }) => {
  await withNewcomer(page);
  await page.goto(agencyUrl("acme", "/sign-up/google"));
  await expect(page.getByLabel("Full name")).toHaveValue("Huda Ali");
  await expect(page.getByText("huda@gmail.com")).toBeVisible();
  await expect(page.getByLabel("Work email")).toHaveCount(0);

  await page.getByRole("button", { name: "Register" }).click();
  await expect(page.getByText("Enter your company’s name.")).toBeVisible();
  await page.getByLabel("Company name").fill("Desert Rose");
  const sent = page.waitForRequest((request) => request.method() === "POST");
  await page.getByRole("button", { name: "Register" }).click();
  expect((await sent).postDataJSON()).toEqual({
    name: "Huda Ali",
    company: "Desert Rose",
    locale: "en",
  });
  await expect(page.getByRole("heading", { name: "Request sent" })).toBeFocused();
  await expect(page.getByText("you can sign in with Google")).toBeVisible();
});

test("someone who already asked is told it still waits", async ({ page }) => {
  await withNewcomer(page, { ...NEWCOMER, isWaiting: true });
  await page.goto(agencyUrl("acme", "/sign-up/google"));
  await expect(page.getByRole("heading", { name: "Your request is being reviewed" })).toBeFocused();
  await expect(page.locator("form")).toHaveCount(0);
});

test("an expired page offers Google again", async ({ page }) => {
  await page.route("**/api/sign-up/google", (route) => route.fulfill(expired));
  await page.goto(agencyUrl("acme", "/sign-up/google"));
  await expect(page.getByRole("alert")).toContainText("This page has expired.");
  await expect(page.getByRole("link", { name: "Continue with Google" })).toBeVisible();
});

test("an invited person leaves for Google, and finds the invitation again if refused", async ({
  page,
}) => {
  await withInvitation(page);
  const away = agencyUrl("acme", "/accept-invitation?error=google");
  await page.route("**/api/auth/google/start-invited", (route) =>
    route.fulfill({ json: { url: away } }),
  );
  await page.goto(agencyUrl("acme", LINK));
  const started = page.waitForRequest("**/api/auth/google/start-invited");
  await page.getByRole("button", { name: "Continue with Google" }).click();
  expect((await started).postDataJSON()).toEqual({ token: "A".repeat(43) });

  await expect(page).toHaveURL(away);
  // Coming back loads the whole app again, which a busy dev server does slowly.
  await expect(page.getByRole("alert")).toContainText("Google didn’t confirm", { timeout: 15_000 });
  await expect(page.getByLabel("Your name")).toHaveValue("Nadia");
});

for (const subdomain of ["acme", "beta"]) {
  for (const colorScheme of ["light", "dark"] as const) {
    for (const [name, path] of [
      ["Finish your request", "/sign-up/google"],
      ["invitation", LINK],
    ] as const) {
      test(`${subdomain}'s ${name} page in ${colorScheme} fits and meets WCAG 2.1 AA`, async ({
        page,
      }) => {
        await page.emulateMedia({ colorScheme });
        await withNewcomer(page);
        await withInvitation(page);
        await page.goto(agencyUrl(subdomain, path));
        await expect(page.locator("form")).toBeVisible();
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - window.innerWidth,
        );
        expect(overflow).toBeLessThanOrEqual(0);
        await expectNoViolations(page);
      });
    }
  }
}
