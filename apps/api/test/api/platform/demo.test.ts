import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { demoEmail } from "@cpsdesk/db";
import { hostOf, originOf, signIn, startTestApp, type TestApp } from "../support/test-app";

let testApp: TestApp;
let director: string;

beforeAll(async () => {
  testApp = await startTestApp({ demo: true });
  director = await signIn(testApp.app, "acme");
}, 120_000);

afterAll(async () => {
  await testApp?.close();
});

const call = (method: "GET" | "POST", url: string, cookie: string, payload?: object) =>
  testApp.app.inject({
    method,
    url,
    headers: { host: hostOf("acme"), origin: originOf("acme"), cookie },
    payload,
  });

const sessionCookie = (res: Awaited<ReturnType<typeof call>>) =>
  `cps_session=${res.cookies.find((c) => c.name === "cps_session")!.value}`;

describe("the demo account switcher", () => {
  it("tells the shell this is a demo site", async () => {
    expect((await call("GET", "/api/agency", "")).json().demo).toBe(true);
  });

  it("lists each role once, from the Director down, and names nobody", async () => {
    const accounts = (await call("GET", "/api/demo/accounts", director)).json();
    const id = expect.any(String);
    expect(accounts).toEqual([
      { id, kind: "staff", role: "director", name: null },
      { id, kind: "staff", role: "super_admin", name: null },
      { id, kind: "staff", role: "admin", name: null },
      { id, kind: "staff", role: "account_manager", name: null },
      { id, kind: "client", role: null, name: null },
    ]);
  });

  it("signs in as the chosen account and ends the old session", async () => {
    const before = await signIn(testApp.app, "acme");
    const accounts = (await call("GET", "/api/demo/accounts", before)).json();
    const client = accounts.find((a: { kind: string }) => a.kind === "client");

    const res = await call("POST", "/api/demo/accounts/switch", before, { userId: client.id });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toMatchObject({ kind: "client", email: demoEmail("client", "acme") });

    const me = await call("GET", "/api/auth/me", sessionCookie(res));
    expect(me.json()).toMatchObject({ kind: "client" });
    expect((await call("GET", "/api/auth/me", before)).statusCode).toBe(401);
  });

  it("needs a session", async () => {
    expect((await call("GET", "/api/demo/accounts", "")).statusCode).toBe(401);
  });

  it("refuses an unknown or malformed account", async () => {
    const unknown = await call("POST", "/api/demo/accounts/switch", director, {
      userId: "00000000-0000-4000-8000-000000000000",
    });
    expect(unknown.statusCode).toBe(404);
    const malformed = await call("POST", "/api/demo/accounts/switch", director, {
      userId: "nope",
    });
    expect(malformed.statusCode).toBe(400);
  });
});
