import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { demoEmail, DEMO_PASSWORD } from "@cpsdesk/db";
import { shellCountsSchema } from "@cpsdesk/contracts";
import { hostOf, originOf, signIn, startTestApp, type TestApp } from "../support/test-app";

let testApp: TestApp;

beforeAll(async () => {
  testApp = await startTestApp();
}, 120_000);

afterAll(async () => {
  await testApp?.close();
});

const counts = (cookie?: string, subdomain = "acme") =>
  testApp.app.inject({
    method: "GET",
    url: "/api/shell/counts",
    headers: { host: hostOf(subdomain), origin: originOf(subdomain), cookie: cookie ?? "" },
  });

describe("GET /shell/counts", () => {
  it.each([
    ["director", { messages: 0, notifications: 0, inquiries: 0, activityReports: 0 }],
    ["admin", { messages: 0, notifications: 0, activityReports: 0 }],
    ["client", { messages: 0, notifications: 0 }],
  ] as const)("answers the %s with the shared contract", async (role, expected) => {
    const cookie = await signIn(testApp.app, "acme", DEMO_PASSWORD, demoEmail(role, "acme"));
    const res = await counts(cookie);
    expect(res.statusCode).toBe(200);
    expect(shellCountsSchema.parse(res.json())).toEqual(expected);
  });

  it("leaves Messages and Notifications out for a client's teammate", async () => {
    const cookie = await signIn(testApp.app, "acme", DEMO_PASSWORD, "teammate@acme.test");
    expect((await counts(cookie)).json()).toEqual({});
  });

  it("needs a session", async () => {
    const res = await counts();
    expect(res.statusCode).toBe(401);
  });

  it("gives an unknown host the plain 404", async () => {
    const res = await testApp.app.inject({
      method: "GET",
      url: "/api/shell/counts",
      headers: { host: "nobody.cpsdesk.test" },
    });
    expect(res.statusCode).toBe(404);
    expect(res.json()).toEqual({ error: { code: "not_found", message: "Not found" } });
  });
});
