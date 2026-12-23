import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { DEMO_PASSWORD, demoEmail } from "@cpsdesk/db";
import { freshAddress, hostOf, originOf, startTestApp, type TestApp } from "../support/test-app";

const FIREFOX = "Mozilla/5.0 (X11; Linux x86_64; rv:133.0) Gecko/20100101 Firefox/133.0";
let testApp: TestApp;

beforeAll(async () => {
  testApp = await startTestApp();
}, 120_000);

afterAll(async () => {
  await testApp?.close();
});

beforeEach(async () => {
  await testApp.mailSettled();
  testApp.mail.sent.length = 0;
});

const post = (url: string, payload: object, cookie?: string) =>
  testApp.app.inject({
    method: "POST",
    url,
    headers: {
      host: hostOf("acme"),
      origin: originOf("acme"),
      "user-agent": FIREFOX,
      ...(cookie && { cookie }),
    },
    payload,
    remoteAddress: freshAddress(),
  });

async function signIn(email: string, password = DEMO_PASSWORD, cookie?: string) {
  const res = await post("/api/auth/sign-in", { email, password }, cookie);
  expect(res.statusCode).toBe(200);
  return res.cookies.map((c) => `${c.name}=${c.value}`).join("; ");
}

async function subjectsTo(email: string) {
  await testApp.mailSettled();
  return testApp.mail.sent.filter((mail) => mail.to === email).map((mail) => mail.subject);
}

const NEW_SIGN_IN = "New sign-in to your account";
const PASSWORD_CHANGED = "Your password was changed";

describe("signing in on a browser not used before", () => {
  it("emails the owner, but not for their first browser or one they know", async () => {
    const email = demoEmail("director", "acme");
    const first = await signIn(email);
    expect(await subjectsTo(email)).toEqual([]);
    await signIn(email, DEMO_PASSWORD, first);
    expect(await subjectsTo(email)).toEqual([]);
    await signIn(email);
    expect(await subjectsTo(email)).toEqual([NEW_SIGN_IN]);
    expect(testApp.mail.lastTo(email)!.text).toContain("Firefox on Linux");
  });
});

describe("changing a password", () => {
  const email = demoEmail("admin", "acme");
  const changed = "a-brand-new-passphrase";

  it("emails the owner, and makes every other browser a stranger again", async () => {
    const other = await signIn(email);
    const mine = await signIn(email);
    const res = await post(
      "/api/auth/password",
      { currentPassword: DEMO_PASSWORD, newPassword: changed },
      mine,
    );
    expect(res.statusCode).toBe(204);
    expect(await subjectsTo(email)).toEqual([NEW_SIGN_IN, PASSWORD_CHANGED]);

    await signIn(email, changed, mine);
    expect(await subjectsTo(email)).toHaveLength(2);
    await signIn(email, changed, other);
    expect(await subjectsTo(email)).toEqual([NEW_SIGN_IN, PASSWORD_CHANGED, NEW_SIGN_IN]);
  });

  it("emails the owner after a forgotten password is reset too", async () => {
    await post("/api/auth/password-reset", { email });
    await testApp.mailSettled();
    const token = /#token=([\w-]{43})/.exec(testApp.mail.lastTo(email)!.text)![1]!;
    const res = await post("/api/auth/password-reset/complete", { token, password: changed });
    expect(res.statusCode).toBe(204);
    expect(await subjectsTo(email)).toContain(PASSWORD_CHANGED);
  });
});
