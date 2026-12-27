import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { fakeGoogle } from "../support/fake-google";
import { browserAt } from "../support/google-trip";
import { invitationToken } from "../support/invitation-link";
import { signIn, startTestApp, type TestApp } from "../support/test-app";

let testApp: TestApp;

beforeAll(async () => {
  testApp = await startTestApp({ google: fakeGoogle });
}, 120_000);

afterAll(async () => {
  await testApp?.close();
});

describe("Google newcomers across agencies", () => {
  it("gives another agency nothing for one agency's newcomer", async () => {
    const atAcme = browserAt(testApp, "acme");
    await atAcme.continueWithGoogle({ email: "only-acme@gmail.com" });
    const atBeta = browserAt(testApp, "beta");
    atBeta.cookies.set("cps_google_newcomer", atAcme.cookies.get("cps_google_newcomer")!);

    expect((await atBeta.open("/api/sign-up/google")).statusCode).toBe(410);
    const request = { name: "Huda", company: "Desert Rose", locale: "en" };
    expect((await atBeta.open("/api/sign-up/google", request)).statusCode).toBe(410);
    expect((await atAcme.open("/api/sign-up/google")).statusCode).toBe(200);
  });

  it("won't start from one agency's invitation on another agency's host", async () => {
    const director = await signIn(testApp.app, "beta");
    const token = await invitationToken(testApp, director, "beta", "new-hire@beta.test");
    const start = "/api/auth/google/start-invited";
    expect((await browserAt(testApp, "acme").open(start, { token })).statusCode).toBe(410);
    expect((await browserAt(testApp, "beta").open(start, { token })).statusCode).toBe(200);
  });
});
