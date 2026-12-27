import { demoEmail } from "@cpsdesk/db";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { fakeGoogle } from "../support/fake-google";
import { browserAt } from "../support/google-trip";
import { invitationToken } from "../support/invitation-link";
import { signIn, startTestApp, type TestApp } from "../support/test-app";

const INVITEE = "new-hire@acme.test";
const START = "/api/auth/google/start-invited";
const REFUSED = "/accept-invitation?error=google";

let testApp: TestApp;
let token: string;

beforeAll(async () => {
  testApp = await startTestApp({ google: fakeGoogle });
  const director = await signIn(testApp.app, "acme");
  token = await invitationToken(testApp, director, "acme", INVITEE);
}, 120_000);

afterAll(async () => {
  await testApp?.close();
});

/** Presses the button on the invitation page, then picks this Google account. */
async function joinAs(email: string) {
  const browser = browserAt(testApp, "acme");
  const start = await browser.open(START, { token });
  expect(start.statusCode).toBe(200);
  expect(start.json().url).not.toContain(token);
  return { browser, landedOn: await browser.returnFrom(start.json().url, { email }) };
}

const isLive = async () =>
  (await browserAt(testApp, "acme").open("/api/invitations/check", { token })).statusCode === 200;

describe("joining from an invitation with Google", () => {
  it.each([
    ["a stranger", "stranger@gmail.com"],
    ["a colleague who already has an account", demoEmail("admin", "acme")],
  ])("refuses %s who opens a forwarded link, and keeps it working", async (_, email) => {
    const { browser, landedOn } = await joinAs(email);
    expect(landedOn).toBe(REFUSED);
    expect((await browser.open("/api/auth/me")).statusCode).toBe(401);
    expect(await isLive()).toBe(true);
  });

  it("returns to the invitation when the person cancels", async () => {
    const browser = browserAt(testApp, "acme");
    const { url } = (await browser.open(START, { token })).json();
    const state = new URL(url).searchParams.get("state")!;
    const back = await browser.open(`/api/auth/google/callback?state=${state}`);
    expect(back.headers.location).toContain(REFUSED);
  });

  it("needs a link that still works", async () => {
    const browser = browserAt(testApp, "acme");
    expect((await browser.open(START, { token: "A".repeat(43) })).statusCode).toBe(410);
    expect((await browser.open(START, { token: "short" })).statusCode).toBe(400);
  });

  // Last: the person has joined afterwards.
  it("lets the invited person in without a password, and uses the link up", async () => {
    const { browser, landedOn } = await joinAs(INVITEE);
    expect(landedOn).toBe("/");
    expect((await browser.open("/api/auth/me")).json().email).toBe(INVITEE);
    expect(await isLive()).toBe(false);
  });
});
