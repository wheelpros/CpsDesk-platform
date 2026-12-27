import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { DEMO_PASSWORD, demoEmail } from "@cpsdesk/db";
import type { IdentityProvider } from "../../../src/core/auth/google/google-identity";
import { caller } from "../support/people";
import {
  freshAddress,
  hostOf,
  originOf,
  signIn,
  startTestApp,
  type TestApp,
} from "../support/test-app";

const NEW_PASSWORD = "a-brand-new-passphrase";
const invitee = "new-colleague@acme.test";

/** Vouches for the invited person, with the nonce the attempt asked for. */
const fakeGoogle: IdentityProvider = {
  authorizationUrl: ({ state, nonce }) => new URL(`https://google.test/?${state}&${nonce}`),
  exchange: async (nonce) => ({
    subject: "google-invitee",
    email: invitee,
    emailVerified: true,
    name: null,
    nonce,
  }),
};

let testApp: TestApp;
let call: ReturnType<typeof caller>;
let director: string;

beforeAll(async () => {
  testApp = await startTestApp({ google: fakeGoogle });
  call = caller(testApp.app);
  director = await signIn(testApp.app, "acme");
}, 120_000);

afterAll(async () => {
  await testApp?.close();
});

const post = (url: string, payload: object) =>
  testApp.app.inject({
    method: "POST",
    url,
    headers: { host: hostOf("acme"), origin: originOf("acme") },
    payload,
    remoteAddress: freshAddress(),
  });

const get = (url: string, host: string) =>
  testApp.app.inject({ url, headers: { host }, remoteAddress: freshAddress() });

async function emailedToken(email: string) {
  await testApp.mailSettled();
  return /#token=([\w-]{43})/.exec(testApp.mail.lastTo(email)!.text)![1]!;
}

async function resetLink(email: string) {
  await post("/api/auth/password-reset", { email });
  return emailedToken(email);
}

async function invite(email: string) {
  const res = await call(director, "POST", "/api/settings/staff", {
    name: "New Colleague",
    email,
    role: "admin",
    departmentId: null,
    reportsToId: null,
  });
  expect(res.statusCode, res.body).toBe(201);
  return emailedToken(email);
}

const isInvitationLive = async (token: string) =>
  (await post("/api/invitations/check", { token })).statusCode === 200;

describe("links left over once they are no longer needed", () => {
  it("a reset link stops working when the password is changed another way", async () => {
    const email = demoEmail("admin", "acme");
    const cookie = await signIn(testApp.app, "acme", DEMO_PASSWORD, email);
    const token = await resetLink(email);
    const changed = await call(cookie, "POST", "/api/auth/password", {
      currentPassword: DEMO_PASSWORD,
      newPassword: NEW_PASSWORD,
    });
    expect(changed.statusCode).toBe(204);
    expect((await post("/api/auth/password-reset/check", { token })).statusCode).toBe(410);
  });

  it("an invitation stops working when a reset link set the first password", async () => {
    const invitation = await invite("reset-instead@acme.test");
    const token = await resetLink("reset-instead@acme.test");
    expect(await isInvitationLive(invitation)).toBe(true);
    await post("/api/auth/password-reset/complete", { token, password: NEW_PASSWORD });
    expect(await isInvitationLive(invitation)).toBe(false);
  });

  it("an invitation stops working when the person joins with Google", async () => {
    const invitation = await invite(invitee);
    const start = await get("/api/auth/google/start", hostOf("acme"));
    const [state, nonce] = (start.headers.location as string).split("?")[1]!.split("&");
    const back = await get(
      `/api/auth/google/callback?state=${state}&code=${nonce}`,
      "auth.cpsdesk.test",
    );
    expect(back.headers.location).toContain("/api/auth/google/finish");
    expect(await isInvitationLive(invitation)).toBe(false);
  });
});
