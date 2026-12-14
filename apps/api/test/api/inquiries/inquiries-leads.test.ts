import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { LeadPage } from "@cpsdesk/contracts";
import { auditEvents, createDb, demoEmail, eq, withTenant, type Db } from "@cpsdesk/db";
import { inquiryFixtures } from "../support/inquiry-fixtures";
import { agencyIdOf, signInAs } from "../support/people";
import { signIn, startTestApp, type TestApp } from "../support/test-app";

let testApp: TestApp;
let use: ReturnType<typeof inquiryFixtures>;
let director: string;
let manager: string;
let managerId: string;
let admin: string;
let owner: { db: Db; pool: { end: () => Promise<void> } };
let acmeId: string;

beforeAll(async () => {
  testApp = await startTestApp();
  use = inquiryFixtures(testApp);
  director = await signIn(testApp.app, "acme");
  manager = await signInAs(testApp.app, "account_manager");
  admin = await signInAs(testApp.app, "admin");
  managerId = await use.idOf(manager);
  owner = createDb(testApp.database.ownerUrl, 1);
  acmeId = await agencyIdOf(testApp.app, "acme");
}, 240_000);

afterAll(async () => {
  await owner?.pool.end();
  await testApp?.close();
});

const leads = async (cookie: string, query = ""): Promise<LeadPage> =>
  (await use.call(cookie, "GET", `/api/inquiries/leads${query}`)).json();

const lead = (id: string) => `/api/inquiries/leads/${id}`;

const wonThisMonth = async (): Promise<number> =>
  (await use.call(director, "GET", "/api/inquiries")).json().stats.wonThisMonth;

/** An inquiry the account manager owns, with one lead in it. */
async function managersLead() {
  const inquiry = await use.create(director, { ownerUserId: managerId });
  await use.submit(inquiry);
  return { inquiry, lead: await use.latestLead(director, inquiry) };
}

describe("reading leads", () => {
  it("acknowledges only the viewer's current leads without changing status", async () => {
    const { inquiry } = await managersLead();
    const url = `/api/inquiries/${inquiry.id}`;
    const count = async (cookie: string) =>
      (await use.call(cookie, "GET", "/api/shell/counts")).json().inquiries;
    const before = await count(manager);
    const other = await count(director);
    for (let n = 0; n < 2; n++)
      expect((await use.call(manager, "POST", url + "/read")).statusCode).toBe(204);
    expect(await count(manager)).toBe(before - 1);
    expect(await count(director)).toBe(other);
    expect((await leads(manager, "?inquiry=" + inquiry.id)).counts.new).toBe(1);
    await use.submit(inquiry, { email: "again@example.com" });
    expect(await count(manager)).toBe(before);
  });
  it("lists them newest first, by inquiry, status and search, with status counts", async () => {
    const inquiry = await use.create(director);
    await use.submit(inquiry, { name: "Ada Stone", email: "ada@example.com" });
    await use.submit(inquiry, { name: "Ben Hall", email: "ben@example.com" });
    const first = await use.latestLead(director, inquiry);
    await use.call(director, "POST", `${lead(first.id)}/status`, { status: "contacted" });

    const all = await leads(director, `?inquiry=${inquiry.id}`);
    expect(all.items.map((item) => item.name)).toEqual(["Ben Hall", "Ada Stone"]);
    expect(all.items[0]!.inquiry).toEqual({ id: inquiry.id, title: inquiry.title });
    expect(all.counts).toEqual({ new: 1, contacted: 1, client: 0, archived: 0 });

    const fresh = await leads(director, `?inquiry=${inquiry.id}&status=new`);
    expect(fresh.items.map((item) => item.name)).toEqual(["Ada Stone"]);
    expect(fresh.counts.contacted).toBe(1);

    const found = await leads(director, `?q=ben@example`);
    expect(found.items.map((item) => item.name)).toContain("Ben Hall");
    expect(found.items.map((item) => item.name)).not.toContain("Ada Stone");
  });

  it("narrows to the leads of one owner's inquiries", async () => {
    const { lead: managers } = await managersLead();
    const others = await use.create(director);
    await use.submit(others);
    const owned = (await leads(director, `?owner=${managerId}`)).items.map((item) => item.id);
    expect(owned).toContain(managers.id);
    expect(owned).not.toContain((await use.latestLead(director, others)).id);
  });

  it("opens one with its answers, notes, owner and what the viewer may do", async () => {
    const { lead: seen } = await managersLead();
    expect(seen).toMatchObject({
      name: "Sam Lee",
      email: "sam@example.com",
      status: "new",
      source: "web",
      owner: { id: managerId },
      client: null,
      notes: [],
      can: { work: true, delete: true },
    });
    expect(seen.answers).toEqual([
      { prompt: "Company name", text: "Northwind", choices: null, removed: false },
      { prompt: "What should grow first?", text: null, choices: ["Brand"], removed: false },
    ]);
    const asOwner = (await use.call(manager, "GET", lead(seen.id))).json();
    expect(asOwner.can).toEqual({ work: true, delete: false });
  });

  it("is closed to staff without the Inquiries page", async () => {
    const { lead: seen } = await managersLead();
    expect((await use.call(admin, "GET", "/api/inquiries/leads")).statusCode).toBe(403);
    expect((await use.call(admin, "GET", lead(seen.id))).statusCode).toBe(403);
  });
});

describe("working a lead", () => {
  it("lets the inquiry's owner change the status and add notes", async () => {
    const { lead: seen } = await managersLead();
    const contacted = await use.call(manager, "POST", `${lead(seen.id)}/status`, {
      status: "contacted",
    });
    expect(contacted.json().status).toBe("contacted");
    const noted = await use.call(manager, "POST", `${lead(seen.id)}/notes`, {
      body: "  Called, wants a quote.  ",
    });
    expect(noted.statusCode).toBe(201);
    expect(noted.json().notes).toEqual([
      expect.objectContaining({
        authorName: "Sara Account Manager",
        body: "Called, wants a quote.",
      }),
    ]);
  });

  it("refuses a status set by hand to client, and an empty note", async () => {
    const { lead: seen } = await managersLead();
    const status = await use.call(director, "POST", `${lead(seen.id)}/status`, {
      status: "client",
    });
    expect(status.statusCode).toBe(400);
    const note = await use.call(director, "POST", `${lead(seen.id)}/notes`, { body: "   " });
    expect(note.statusCode).toBe(400);
  });

  it("keeps an account manager off leads of inquiries they don't own", async () => {
    const inquiry = await use.create(director);
    await use.submit(inquiry);
    const theirs = await use.latestLead(director, inquiry);
    expect((await use.call(manager, "GET", lead(theirs.id))).json().can.work).toBe(false);
    const attempts = await Promise.all([
      use.call(manager, "POST", `${lead(theirs.id)}/status`, { status: "archived" }),
      use.call(manager, "POST", `${lead(theirs.id)}/notes`, { body: "Mine now" }),
      use.call(manager, "DELETE", lead(theirs.id)),
    ]);
    expect(attempts.map((res) => res.statusCode)).toEqual([403, 403, 403]);
  });

  it("is the same 404 for an unknown or malformed lead", async () => {
    const unknown = "00000000-0000-4000-8000-000000000000";
    for (const id of [unknown, "not-a-lead"]) {
      expect((await use.call(director, "GET", lead(id))).statusCode).toBe(404);
      expect((await use.call(director, "DELETE", lead(id))).statusCode).toBe(404);
    }
  });
});

describe("making a client from a lead", () => {
  const client = (email: string) => ({
    company: "Northwind",
    ownerName: "Sam Lee",
    ownerEmail: email,
  });

  it("invites the client, ties the lead to it and locks its status", async () => {
    const { lead: seen } = await managersLead();
    const wonBefore = await wonThisMonth();
    const made = await use.call(
      director,
      "POST",
      `${lead(seen.id)}/client`,
      client("sam@northwind.test"),
    );
    expect(made.statusCode).toBe(201);
    expect(made.json()).toMatchObject({ status: "client", client: { name: "Northwind" } });
    expect(await wonThisMonth()).toBe(wonBefore + 1);
    await testApp.mailSettled();
    expect(testApp.mail.lastTo("sam@northwind.test")).toBeDefined();

    const again = await use.call(
      director,
      "POST",
      `${lead(seen.id)}/client`,
      client("x@northwind.test"),
    );
    expect(again.statusCode).toBe(409);
    expect(again.json().error.code).toBe("lead_is_client");
    const status = await use.call(director, "POST", `${lead(seen.id)}/status`, { status: "new" });
    expect(status.statusCode).toBe(409);
  });

  it("needs the right to add clients as well as the lead", async () => {
    const { lead: seen } = await managersLead();
    const res = await use.call(
      manager,
      "POST",
      `${lead(seen.id)}/client`,
      client("am@northwind.test"),
    );
    expect(res.statusCode).toBe(403);
  });

  it("leaves the lead alone when the email already has an account", async () => {
    const { lead: seen } = await managersLead();
    const res = await use.call(
      director,
      "POST",
      `${lead(seen.id)}/client`,
      client("client@acme.test"),
    );
    expect(res.statusCode).toBe(409);
    expect((await use.call(director, "GET", lead(seen.id))).json().status).toBe("new");
  });
});

describe("removing and exporting leads", () => {
  it("lets a manager delete a lead, and records it", async () => {
    const { lead: seen } = await managersLead();
    expect((await use.call(director, "DELETE", lead(seen.id))).statusCode).toBe(204);
    expect((await use.call(director, "GET", lead(seen.id))).statusCode).toBe(404);
    const [event] = await withTenant(owner.db, acmeId, (tx) =>
      tx.select().from(auditEvents).where(eq(auditEvents.targetId, seen.id)),
    );
    expect(event).toMatchObject({ action: "lead.deleted", before: { name: "Sam Lee" } });
  });

  it("exports an inquiry's leads as a workbook to anyone who reads them", async () => {
    const { inquiry } = await managersLead();
    const res = await use.call(manager, "GET", `/api/inquiries/${inquiry.id}/leads/export`);
    expect(res.statusCode).toBe(200);
    expect(res.headers["content-type"]).toContain("spreadsheetml");
    expect(res.headers["content-disposition"]).toContain(".xlsx");
    expect(res.rawPayload.subarray(0, 2).toString()).toBe("PK");
    const missing = "/api/inquiries/00000000-0000-4000-8000-000000000000/leads/export";
    expect((await use.call(manager, "GET", missing)).statusCode).toBe(404);
  });
});

describe("telling the owner", () => {
  const badge = async (cookie: string) =>
    (await use.call(cookie, "GET", "/api/shell/counts")).json().inquiries as number | undefined;

  it("emails the inquiry's owner with a link to the new lead, and not the answers", async () => {
    const { inquiry, lead: seen } = await managersLead();
    await testApp.mailSettled();
    const mail = testApp.mail.sent.findLast(
      (sent) => sent.subject === `New lead: ${inquiry.title}`,
    );
    expect(mail?.to).toBe(demoEmail("account_manager", "acme"));
    expect(mail?.text).toContain(`/inquiries/${inquiry.id}?lead=${seen.id}`);
    expect(mail?.text).toContain("Sam Lee");
    expect(mail?.text).not.toContain("Northwind");
  });

  it("counts new leads the viewer can work on the Inquiries badge", async () => {
    const before = { director: await badge(director), manager: await badge(manager) };
    const { lead: mine } = await managersLead();
    const someone = await use.create(director);
    await use.submit(someone);
    expect(await badge(director)).toBe(before.director! + 2);
    expect(await badge(manager)).toBe(before.manager! + 1);
    await use.call(manager, "POST", `${lead(mine.id)}/status`, { status: "contacted" });
    expect(await badge(manager)).toBe(before.manager);
    expect(await badge(admin)).toBeUndefined();
  });
});

describe("narrowing leads", () => {
  it("keeps only the leads the viewer can work when asked", async () => {
    const { lead: mine } = await managersLead();
    const someone = await use.create(director);
    await use.submit(someone);
    const theirs = await use.latestLead(director, someone);
    const workable = await leads(manager, "?workable=true");
    const ids = workable.items.map((item) => item.id);
    expect(ids).toContain(mine.id);
    expect(ids).not.toContain(theirs.id);
    const everything = await leads(director, "?workable=true");
    expect(everything.items.map((item) => item.id)).toContain(theirs.id);
  });

  it("finds the lead a client was made from", async () => {
    const { lead: seen } = await managersLead();
    const made = await use.call(director, "POST", `${lead(seen.id)}/client`, {
      company: "Contoso",
      ownerName: "Sam Lee",
      ownerEmail: "sam@contoso.test",
    });
    const clientId = made.json().client.id;
    const found = await leads(director, `?client=${clientId}`);
    expect(found.items.map((item) => item.id)).toEqual([seen.id]);
  });
});
