import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { demoEmail, DEMO_PASSWORD } from "@cpsdesk/db";
import { shellCountsSchema } from "@cpsdesk/contracts";
import { PermissionsRepository } from "../../../src/core/permissions/permissions.repository";
import { caller, signInAs } from "../support/people";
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
    [
      "director",
      {
        messages: 0,
        notifications: 0,
        inquiries: 0,
        activityReports: 0,
        teamForms: 0,
        contracts: 0,
      },
    ],
    ["admin", { messages: 0, notifications: 0, activityReports: 0, teamForms: 0, contracts: 0 }],
    ["client", { messages: 0, notifications: 0, contracts: 0 }],
  ] as const)("answers the %s with the shared contract", async (role, expected) => {
    const cookie = await signIn(testApp.app, "acme", DEMO_PASSWORD, demoEmail(role, "acme"));
    const lookups = vi.spyOn(testApp.app.get(PermissionsRepository), "rowsFor");
    try {
      const res = await counts(cookie);
      expect(res.statusCode).toBe(200);
      expect(shellCountsSchema.parse(res.json())).toEqual(expected);
      expect(lookups).toHaveBeenCalledTimes(role === "client" ? 0 : 1);
    } finally {
      lookups.mockRestore();
    }
  });

  it("shows Messages and Notifications for a client's teammate", async () => {
    const cookie = await signIn(testApp.app, "acme", DEMO_PASSWORD, "teammate@acme.test");
    expect((await counts(cookie)).json()).toEqual({ messages: 0, notifications: 0, contracts: 0 });
  });

  it("rechecks revoked badge permissions on the next refresh for that agency only", async () => {
    const { app } = testApp;
    const director = await signInAs(app, "director");
    const acme = await signInAs(app, "admin");
    const beta = await signInAs(app, "admin", "beta");
    const change = async (allowed: false | null) => {
      const result = await caller(app)(director, "PUT", "/api/settings/permissions/roles", {
        changes: [{ role: "admin", permission: "pages.messages", allowed }],
      });
      expect(result.statusCode).toBe(200);
    };
    expect((await counts(acme)).json()).toHaveProperty("messages", 0);
    await change(false);
    try {
      const [revoked, other] = await Promise.all([counts(acme), counts(beta, "beta")]);
      expect(revoked.statusCode).toBe(200);
      expect(revoked.json()).not.toHaveProperty("messages");
      expect(other.json()).toHaveProperty("messages", 0);
    } finally {
      await change(null);
    }
    expect((await counts(acme)).json()).toHaveProperty("messages", 0);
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
