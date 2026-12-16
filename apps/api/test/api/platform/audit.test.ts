import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { DEMO_PASSWORD, auditEvents, demoEmail, sql, withTenant, type Db } from "@cpsdesk/db";
import { DB } from "../../../src/core/database/database.module";
import { AuditRetentionService } from "../../../src/modules/audit/retention/audit-retention.service";
import { agencyIdOf } from "../support/people";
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

function call(cookie: string, method: "GET" | "POST" | "PATCH", url: string, payload?: object) {
  return testApp.app.inject({
    method,
    url,
    payload,
    headers: { host: hostOf("acme"), origin: originOf("acme"), cookie },
  });
}

/** Staff bringing in a client: the change these tests audit. */
const invitation = (company: string) => ({
  company,
  ownerName: "Owner",
  ownerEmail: `owner-${company.toLowerCase().replaceAll(" ", "-")}@audit.test`,
});

const events = async (query = "", cookie = director) =>
  (await call(cookie, "GET", `/api/audit-events${query}`)).json();

describe("the change history", () => {
  it("names who did it, what and for which client, showing only listed values", async () => {
    const invited = (await call(director, "POST", "/api/clients", invitation("Audited Co"))).json();
    const [latest] = (await events()).items;
    expect(latest).toMatchObject({
      action: "client.invited",
      area: "clients",
      actor: { name: "Acme Director", removed: false },
      target: { type: "client_account", id: invited.id, label: "Audited Co", exists: true },
      client: { id: invited.id, name: "Audited Co" },
      via: "browser",
    });
    expect(latest.changes).toEqual([
      { field: "company", kind: { kind: "text" }, before: null, after: "Audited Co" },
      {
        field: "owner",
        kind: { kind: "text" },
        before: null,
        after: "owner-audited-co@audit.test",
      },
    ]);
    expect(latest).not.toHaveProperty("ipAddress");
    expect(latest).not.toHaveProperty("requestId");
  });

  it("keeps historical client merges readable without exposing the former owner's email", async () => {
    const db = testApp.app.get<Db>(DB);
    const agencyId = await agencyIdOf(testApp.app, "acme");
    const { id } = (await call(director, "POST", "/api/clients", invitation("History Co"))).json();
    await withTenant(db, agencyId, (tx) =>
      tx.insert(auditEvents).values({
        agencyId,
        action: "client.merged",
        via: "browser",
        targetType: "client_account",
        targetId: id,
        clientAccountId: id,
        before: { source: { ownerEmail: "former@example.test" } },
        after: { moved: { people: 1 } },
      }),
    );
    const history = await events(`?client=${id}`);
    expect(history.items).toContainEqual(
      expect.objectContaining({ action: "client.merged", area: "clients", changes: [] }),
    );
    expect(JSON.stringify(history)).not.toContain("former@example.test");
  });

  it("shows only the values an edit changed", async () => {
    const { id } = (await call(director, "POST", "/api/clients", invitation("Edited Co"))).json();
    const edit = await call(director, "PATCH", `/api/clients/${id}`, {
      company: "Edited Co Ltd",
      phone: "",
      whatsapp: "",
      website: "",
      description: "",
    });
    expect(edit.statusCode).toBe(200);
    const [latest] = (await events(`?client=${id}`)).items;
    expect(latest.action).toBe("client.details_updated");
    expect(latest.changes).toEqual([
      { field: "company", kind: { kind: "text" }, before: "Edited Co", after: "Edited Co Ltd" },
    ]);
  });

  it("pages ten at a time with a total", async () => {
    for (let i = 0; i < 11; i++)
      await call(director, "POST", "/api/clients", invitation(`Paged ${i}`));
    const first = await events("?q=Paged");
    const second = await events("?q=Paged&page=2");
    expect(first).toMatchObject({ total: 11, page: 1, pageSize: 10 });
    expect(first.items).toHaveLength(10);
    expect(second.items).toHaveLength(1);
    expect(first.items[0].target.label).toBe("Paged 10");
  });

  it("filters by area, person, how and day", async () => {
    const clients = await events("?area=clients");
    expect(clients.items.every((e: { area: string }) => e.area === "clients")).toBe(true);
    const me = (await call(director, "GET", "/api/auth/me")).json();
    const mine = await events(`?person=${me.id}`);
    expect(mine.items.every((e: { actor: { id: string } }) => e.actor.id === me.id)).toBe(true);
    expect((await events("?via=ai")).total).toBe(0);
    expect((await events("?to=2000-01-01")).total).toBe(0);
    const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Riyadh" });
    expect((await events(`?from=${today}&to=${today}&tz=Asia/Riyadh`)).total).toBeGreaterThan(0);
  });

  it("refuses a malformed filter", async () => {
    const tries = await Promise.all(
      ["?area=nope", "?person=x", "?from=yesterday", "?tz=Mars/Base"].map((q) =>
        call(director, "GET", `/api/audit-events${q}`),
      ),
    );
    expect(tries.map((res) => res.statusCode)).toEqual([400, 400, 400, 400]);
  });

  it("offers the people and clients in the history as filters", async () => {
    const filters = (await call(director, "GET", "/api/audit-events/filters")).json();
    expect(filters.people).toContainEqual(
      expect.objectContaining({ name: "Acme Director", kind: "staff", removed: false }),
    );
    expect(filters.clients.map((c: { name: string }) => c.name)).toContain("Audited Co");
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
    const actions = (await events("?area=account")).items
      .slice(0, 3)
      .map((e: { action: string }) => e.action);
    expect(actions).toEqual(["auth.signed_out", "auth.password_changed", "auth.signed_in"]);
  });

  it("is only shown to people who hold Tracking", async () => {
    const manager = await signIn(
      testApp.app,
      "acme",
      "a-much-longer-password",
      demoEmail("account_manager", "acme"),
    );
    const tries = await Promise.all([
      call(manager, "GET", "/api/audit-events"),
      call(manager, "GET", "/api/audit-events/filters"),
    ]);
    expect(tries.map((res) => res.statusCode)).toEqual([403, 403]);
  });

  it("forgets changes after 12 months", async () => {
    const db = testApp.app.get<Db>(DB);
    const agencyId = await agencyIdOf(testApp.app, "acme");
    const aged = (action: string, months: number) =>
      withTenant(db, agencyId, (tx) =>
        tx.insert(auditEvents).values({
          agencyId,
          action,
          via: "system",
          createdAt: sql`now() - make_interval(months => ${months})`,
        }),
      );
    await aged("test.year_and_a_month", 13);
    await aged("test.eleven_months", 11);

    await testApp.app.get(AuditRetentionService).run();

    const left = await withTenant(db, agencyId, (tx) =>
      tx.select({ action: auditEvents.action }).from(auditEvents),
    );
    const actions = left.map((row) => row.action);
    expect(actions).toContain("test.eleven_months");
    expect(actions).not.toContain("test.year_and_a_month");
  });
});
