import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { demoEmail } from "@cpsdesk/db";
import { resetTwoStepCommand } from "../../../../src/cli/agencies/reset-two-step";
import { codeFor, fakeGoogle } from "../../support/fake-google";
import { invitationToken } from "../../support/invitation-link";
import { platformAccess } from "../../support/platform-access";
import { freshAddress, hostOf, startTestApp, type TestApp } from "../../support/test-app";
import { appCode, browserOn, setUpApp, type TestBrowser } from "../../support/two-step";

let testApp: TestApp;
let director: TestBrowser;

beforeAll(async () => {
  testApp = await startTestApp({ twoStep: true, google: fakeGoogle });
  director = browserOn(testApp);
  await setUpApp(director, "director");
}, 120_000);

afterAll(async () => {
  await testApp?.close();
});

/** Goes to "Google" and back to the agency's own address. */
async function throughGoogle(browser: TestBrowser, email: string, redirect: string) {
  const start = await browser.get(
    `/api/auth/google/start?redirect=${encodeURIComponent(redirect)}`,
  );
  const google = new URL(start.headers.location as string);
  const code = codeFor({
    subject: `google-${email}`,
    email,
    emailVerified: true,
    nonce: google.searchParams.get("nonce")!,
  });
  const state = encodeURIComponent(google.searchParams.get("state")!);
  const back = await testApp.app.inject({
    method: "GET",
    url: `/api/auth/google/callback?state=${state}&code=${code}`,
    headers: { host: hostOf("auth") },
    remoteAddress: freshAddress(),
  });
  const finish = new URL(back.headers.location as string);
  return browser.get(`${finish.pathname}${finish.search}`);
}

describe("signing in with Google", () => {
  it("asks for the code too, then goes on to the page the person wanted", async () => {
    const { key } = await setUpApp(browserOn(testApp), "admin");
    const browser = browserOn(testApp);
    const landed = await throughGoogle(browser, demoEmail("admin", "acme"), "/clients");
    expect(landed.statusCode).toBe(302);
    expect(landed.headers.location).toBe("/two-step?redirect=%2Fclients");
    expect(await browser.isSignedIn()).toBe(false);
    const code = { code: appCode(key), trustDevice: true };
    expect((await browser.post("/api/auth/two-step/verify", code)).statusCode).toBe(200);
    expect(await browser.isSignedIn()).toBe(true);

    await browser.post("/api/auth/sign-out");
    const trusted = await throughGoogle(browser, demoEmail("admin", "acme"), "/clients");
    expect(trusted.headers.location).toBe("/clients");
    expect(await browser.isSignedIn()).toBe(true);
  });
});

describe("accepting an invitation", () => {
  it("has the new person set two-step sign-in up before they get in", async () => {
    const cookie = [...director.jar].map(([name, value]) => `${name}=${value}`).join("; ");
    const token = await invitationToken(testApp, cookie, "acme", "new-hire@acme.test");
    const browser = browserOn(testApp);
    const joined = await browser.post("/api/invitations/accept", {
      token,
      name: "New Hire",
      password: "a-brand-new-passphrase",
    });
    expect(joined.json(), joined.body).toEqual({ twoStep: true });
    expect(await browser.isSignedIn()).toBe(false);
    expect((await browser.get("/api/auth/two-step")).json().step).toBe("setup");
  });
});

describe("the reset command on the server", () => {
  const run = (email: string) =>
    resetTwoStepCommand.run(
      ["--subdomain", "acme", "--email", email],
      platformAccess(testApp, { mailer: testApp.mail }),
    );

  it("lets a Director without phone and codes set it up again", async () => {
    const browser = browserOn(testApp, "acme");
    const { lines } = await run(demoEmail("director", "acme").toUpperCase());
    expect(lines.join("\n")).toContain(demoEmail("director", "acme"));
    expect(await director.isSignedIn()).toBe(false);
    await browser.signIn("director");
    expect((await browser.get("/api/auth/two-step")).json().step).toBe("setup");
    expect(testApp.mail.lastTo(demoEmail("director", "acme"))!.subject).toBe(
      "Two-step sign-in was reset",
    );
  });

  it("says so when there is nothing to reset", async () => {
    await expect(run("nobody@acme.test")).rejects.toThrow(/has no two-step sign-in/);
  });
});
