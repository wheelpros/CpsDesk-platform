/* Helpers for tests of two-step sign-in: a browser that keeps its cookies, and an authenticator app. */
import { DEMO_PASSWORD, demoEmail } from "@cpsdesk/db";
import { timeStepAt, totpCode } from "../../../src/core/auth/two-step/codes/totp";
import type { DemoPerson } from "./people";
import { freshAddress, hostOf, originOf, type TestApp } from "./test-app";

type Method = "GET" | "POST" | "DELETE";

/** One browser on one agency's address, holding whatever cookies the API sets. */
export function browserOn({ app }: TestApp, subdomain = "acme") {
  const jar = new Map<string, string>();
  const remoteAddress = freshAddress();
  const send = async (method: Method, url: string, payload?: object) => {
    const res = await app.inject({
      method,
      url,
      payload,
      remoteAddress,
      headers: {
        host: hostOf(subdomain),
        origin: originOf(subdomain),
        cookie: [...jar].map(([name, value]) => `${name}=${value}`).join("; ") || "none=1",
      },
    });
    for (const { name, value } of res.cookies) {
      if (value) jar.set(name, value);
      else jar.delete(name);
    }
    return res;
  };
  const get = (url: string) => send("GET", url);
  const post = (url: string, payload?: object) => send("POST", url, payload);
  return {
    jar,
    get,
    post,
    emailOf: (person: DemoPerson) => demoEmail(person, subdomain),
    signIn: (person: DemoPerson, password = DEMO_PASSWORD) =>
      post("/api/auth/sign-in", { email: demoEmail(person, subdomain), password }),
    isSignedIn: async () => (await get("/api/auth/me")).statusCode === 200,
  };
}
export type TestBrowser = ReturnType<typeof browserOn>;

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

/** The code an app shows for a typed key, some 30-second steps from now. */
export function appCode(key: string, stepsAhead = 0): string {
  const bits = [...key].map((c) => ALPHABET.indexOf(c).toString(2).padStart(5, "0")).join("");
  const bytes = bits.match(/.{8}/g)!.map((byte) => parseInt(byte, 2));
  return totpCode(Buffer.from(bytes), timeStepAt(new Date()) + stepsAhead);
}

/** Signs in and sets up an app. Returns the app's key and the recovery codes. */
export async function setUpApp(browser: TestBrowser, person: DemoPerson, trustDevice = false) {
  await browser.signIn(person);
  const { key } = (await browser.post("/api/auth/two-step/app")).json() as { key: string };
  const done = await browser.post("/api/auth/two-step/setup", {
    method: "app",
    code: appCode(key, -1),
    trustDevice,
  });
  if (done.statusCode !== 200) throw new Error(`setup failed: ${done.statusCode} ${done.body}`);
  return { key, recoveryCodes: done.json().recoveryCodes as string[] };
}

/** Signs in and sets up codes by email. */
export async function setUpEmail(
  testApp: TestApp,
  browser: TestBrowser,
  person: DemoPerson,
  trustDevice = false,
) {
  await browser.signIn(person);
  const sent = await browser.post("/api/auth/two-step/email");
  if (sent.statusCode !== 202) throw new Error(`no code: ${sent.statusCode} ${sent.body}`);
  const code = await emailedCode(testApp, browser.emailOf(person));
  const done = await browser.post("/api/auth/two-step/setup", {
    method: "email",
    code,
    trustDevice,
  });
  if (done.statusCode !== 200) throw new Error(`setup failed: ${done.statusCode} ${done.body}`);
}

export async function emailedCode(testApp: TestApp, email: string): Promise<string> {
  await testApp.mailSettled();
  return /^\d{6}$/m.exec(testApp.mail.lastTo(email)!.text)![0];
}
