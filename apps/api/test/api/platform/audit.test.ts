import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { DEMO_PASSWORD, demoEmail } from "@cpsdesk/db";
import { hostOf, originOf, signIn, startTestApp, type TestApp } from "../support/test-app";

let testApp: TestApp;
let director: string;

beforeAll(async () => {
  testApp = await startTestApp();
  director = await signIn(testApp.app, "acme");
}, 120_000);

afterAll(async () => {
  await testApp?.close();
});

function call(
  cookie: string,
  method: "GET" | "POST",
  url: string,
  payload?: object,
  subdomain = "acme",
) {
  return testApp.app.inject({
    method,
    url,
    payload,
    headers: {
      host: hostOf(subdomain),
      origin: originOf(subdomain),
      cookie,
      "x-request-id": "req-audit-test-1",
    },
  });
}

/** Staff bringing in a client: the change these tests audit. */
const invitation = (company: string) => ({
  company,
  ownerName: "Owner",
  ownerEmail: `owner-${company.toLowerCase().replaceAll(" ", "-")}@audit.test`,
});

const events = async (cookie = director, query = "") =>
  (await call(cookie, "GET", `/api/audit-events${query}`)).json();

describe("the audit trail", () => {
  it("records a client invitation with who did it, what changed and the request", async () => {
    await call(director, "POST", "/api/clients", invitation("Audited Co"));
    const [latest] = (await events()).items;
    expect(latest).toMatchObject({
      action: "client.invited",
      actorName: "Acme Director",
      targetType: "client_account",
      after: { company: "Audited Co", owner: "owner-audited-co@audit.test" },
      via: "browser",
    });
  });

  it("records sign-ins, password changes and sign-outs", async () => {
    const cookie = await signIn(
      testApp.app,
      "acme",
      DEMO_PASSWORD,
      demoEmail("account_manager", "acme"),
    );
    await call(cookie, "POST", "/api/auth/password", {
      currentPassword: DEMO_PASSWORD,
      newPassword: "a-much-longer-password",
    });
    await call(cookie, "POST", "/api/auth/sign-out");
    const actions = (await events()).items.slice(0, 3).map((e: { action: string }) => e.action);
    expect(actions).toEqual(["auth.signed_out", "auth.password_changed", "auth.signed_in"]);
  });

  it("pages newest first without repeats", async () => {
    for (let i = 0; i < 3; i++)
      await call(director, "POST", "/api/clients", invitation(`Paged ${i}`));
    const first = await events(director, "?limit=2");
    const second = await events(director, `?limit=2&before=${first.nextCursor}`);
    expect(first.items).toHaveLength(2);
    expect(first.nextCursor).toBeTruthy();
    const ids = [...first.items, ...second.items].map((e: { id: string }) => e.id);
    expect(new Set(ids).size).toBe(4);
    expect(first.items[0].after).toMatchObject({ company: "Paged 2" });
  });

  it("rejects a cursor that didn't come from the list", async () => {
    const res = await call(director, "GET", "/api/audit-events?before=bm90LWEtY3Vyc29y");
    expect(res.statusCode).toBe(400);
  });

  it("is only shown to people who hold Tracking", async () => {
    const manager = await signIn(
      testApp.app,
      "acme",
      "a-much-longer-password",
      demoEmail("account_manager", "acme"),
    );
    expect((await call(manager, "GET", "/api/audit-events")).statusCode).toBe(403);
  });

  it("never shows another agency's events", async () => {
    const betaDirector = await signIn(testApp.app, "beta");
    const res = await call(betaDirector, "GET", "/api/audit-events", undefined, "beta");
    const actions = res.json().items.map((e: { action: string; after: unknown }) => e.after);
    expect(actions).not.toContainEqual({ name: "Audited Co" });
  });
});
