import type { DemoRequest } from "@cpsdesk/contracts";
import { auditEvents, createDb, demoEmail, withTenant } from "@cpsdesk/db";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { newToken } from "../../../src/core/auth/tokens";
import { hostOf, originOf, signIn } from "../support/test-app";
import { DESK, startSalesDesk, visitor, type SalesDesk } from "./support/sales-desk";

let desk: SalesDesk;

beforeAll(async () => {
  desk = await startSalesDesk();
}, 180_000);

afterAll(async () => {
  await desk?.close();
});

const newest = async () => (await desk.list()).items[0]!;
const trail = async () => {
  const { db, pool } = createDb(desk.database.ownerUrl, 1);
  const { id } = (await desk.ask("GET", "/api/agency")).json<{ id: string }>();
  const events = await withTenant(db, id, (tx) => tx.select().from(auditEvents));
  await pool.end();
  return events.filter((event) => event.targetType === "demo_request");
};

describe("taking requests from the website", () => {
  it("stores what the visitor sent, as a new request", async () => {
    expect((await desk.send()).statusCode).toBe(204);
    expect(await newest()).toMatchObject({
      ...visitor,
      email: "layla@haddad.example",
      status: "new",
      note: null,
      demoLinkId: null,
    });
  });

  it("asks only for a name, a company and an email", async () => {
    const { name, company, email } = visitor;
    expect((await desk.send({ name, company, email })).statusCode).toBe(204);
    expect(await newest()).toMatchObject({ phone: null, message: null, businessType: null });
    for (const wrong of [{ name: " " }, { email: "layla" }, { businessType: "bakery" }])
      expect((await desk.send({ ...visitor, ...wrong })).statusCode).toBe(400);
  });

  it("takes nothing without the website's key", async () => {
    const before = (await desk.list()).total;
    for (const authorization of ["", "Bearer ", `Bearer ${newToken()}`, desk.requestsKey])
      expect((await desk.send(visitor, { authorization })).statusCode).toBe(401);
    expect((await desk.list()).total).toBe(before);
  });

  it("is not for browsers, even with the key", async () => {
    const answer = await desk.send(visitor, { origin: "https://cpsdesk.example" });
    expect(answer.statusCode).toBe(403);
  });
});

describe("following a request up", () => {
  let request: DemoRequest;

  beforeAll(async () => {
    await desk.send({ ...visitor, name: "Tom Becker", company: "Becker 100% Studio" });
    request = await newest();
  });

  it("finds it by name or company, and counts every status the search finds", async () => {
    for (const search of ["becker", "100%", "tom"]) {
      const page = await desk.list(`?search=${encodeURIComponent(search)}`);
      expect(page.items.map(({ id }) => id)).toEqual([request.id]);
      expect(page.counts).toEqual({ new: 1, contacted: 0, demo_sent: 0, closed: 0 });
    }
    expect((await desk.list("?search=nobody")).total).toBe(0);
  });

  it("moves it along, and leaves it out of the new ones in the menu", async () => {
    const waiting = async () =>
      (await desk.ask("GET", "/api/shell/counts")).json<{ demoRequests: number }>().demoRequests;
    const before = await waiting();
    const url = `/api/sales/requests/${request.id}/status`;
    const moved = await desk.ask("POST", url, { status: "contacted" });
    expect(moved.json()).toMatchObject({ id: request.id, status: "contacted" });
    expect(await waiting()).toBe(before - 1);

    const contacted = await desk.list("?status=contacted");
    expect(contacted.items.map(({ id }) => id)).toEqual([request.id]);
    expect(contacted.counts).toMatchObject({ new: before - 1, contacted: 1 });
    expect((await desk.ask("POST", url, { status: "won" })).statusCode).toBe(400);
  });

  it("keeps a note, and forgets an emptied one", async () => {
    const save = (note: string) =>
      desk.ask("PUT", `/api/sales/requests/${request.id}/note`, { note });
    expect((await save(" Call after 5 ")).json()).toMatchObject({ note: "Call after 5" });
    expect((await save(" ")).json()).toMatchObject({ note: null });
    expect((await save("a".repeat(2001))).statusCode).toBe(400);
  });

  it("deletes it for good, and the trail keeps only the company", async () => {
    const url = `/api/sales/requests/${request.id}`;
    expect((await desk.ask("DELETE", url)).statusCode).toBe(204);
    expect((await desk.ask("DELETE", url)).statusCode).toBe(404);
    expect((await desk.list("?search=becker")).total).toBe(0);

    const events = (await trail()).filter((event) => event.targetId === request.id);
    expect(events.map((event) => event.action).sort()).toEqual([
      "demo_request.deleted",
      "demo_request.status_changed",
    ]);
    expect(events.every((event) => event.targetLabel === "Becker 100% Studio")).toBe(true);
    expect(JSON.stringify(events)).not.toMatch(/Tom Becker|haddad\.example/);
  });
});

describe("who works at the desk", () => {
  it("is the Director alone", async () => {
    const admin = await signIn(desk.app, DESK, undefined, demoEmail("super_admin", DESK));
    const as = (cookie: string) =>
      desk.app.inject({
        url: "/api/sales/requests",
        headers: { host: hostOf(DESK), origin: originOf(DESK), cookie },
      });
    expect((await as(admin)).statusCode).toBe(403);
    expect((await as("")).statusCode).toBe(401);
  });

  it("is not whoever asks for an account", async () => {
    const profile = (await desk.ask("GET", "/api/agency")).json();
    expect(profile).toMatchObject({ salesDesk: true, signUpOpen: false, demo: false });
  });
});
