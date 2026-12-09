import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { InquiryPage } from "@cpsdesk/contracts";
import { auditEvents, createDb, eq, inquiries, users, withTenant, type Db } from "@cpsdesk/db";
import { asUpdate, inquiryFixtures, inquiryInput } from "../support/inquiry-fixtures";
import { agencyIdOf, signInAs } from "../support/people";
import { signIn, startTestApp, type TestApp } from "../support/test-app";

let testApp: TestApp;
let use: ReturnType<typeof inquiryFixtures>;
let director: string;
let manager: string;
let admin: string;
let owner: { db: Db; pool: { end: () => Promise<void> } };
let acmeId: string;

beforeAll(async () => {
  testApp = await startTestApp();
  use = inquiryFixtures(testApp);
  director = await signIn(testApp.app, "acme");
  manager = await signInAs(testApp.app, "account_manager");
  admin = await signInAs(testApp.app, "admin");
  owner = createDb(testApp.database.ownerUrl, 1);
  acmeId = await agencyIdOf(testApp.app, "acme");
}, 240_000);

afterAll(async () => {
  await owner?.pool.end();
  await testApp?.close();
});

const page = async (cookie: string, query = ""): Promise<InquiryPage> =>
  (await use.call(cookie, "GET", `/api/inquiries${query}`)).json();

describe("building an inquiry", () => {
  it("saves it with its questions, owner and link, and records it", async () => {
    const inquiry = await use.create(director, { reference: "WEB-01", closesOn: "2099-01-31" });
    expect(inquiry).toMatchObject({
      title: "Free growth consultation",
      reference: "WEB-01",
      status: "open",
      takingAnswers: true,
      closesOn: "2099-01-31",
      leadCount: 0,
      canManage: true,
      version: 1,
    });
    expect(inquiry.questions.map((q) => [q.type, q.prompt, q.options])).toEqual([
      ["text", "Company name", []],
      ["checklist", "What should grow first?", ["Sales", "Brand"]],
    ]);
    const events = await withTenant(owner.db, acmeId, (tx) =>
      tx.select().from(auditEvents).where(eq(auditEvents.targetId, inquiry.id)),
    );
    expect(events.map((event) => event.action)).toEqual(["inquiry.created"]);
  });

  it("refuses a link another inquiry uses, and a closing day already over", async () => {
    const first = await use.create(director);
    const owner = await use.ownerOf(director);
    const taken = await use.call(director, "POST", "/api/inquiries", {
      ...inquiryInput({ slug: first.slug }),
      ownerUserId: owner,
    });
    expect(taken.statusCode).toBe(409);
    expect(taken.json().error.code).toBe("slug_taken");
    const past = await use.call(director, "POST", "/api/inquiries", {
      ...inquiryInput({ closesOn: "2020-01-01" }),
      ownerUserId: owner,
    });
    expect(past.statusCode).toBe(400);
  });

  it("refuses an owner who can't follow leads up", async () => {
    const people = (await use.call(director, "GET", "/api/inquiries/owners")).json().items;
    const staff = await withTenant(owner.db, acmeId, (tx) => tx.select().from(users));
    const outsider = staff.find((user) => user.role === "admin")!;
    expect(people.map((p: { id: string }) => p.id)).not.toContain(outsider.id);
    const res = await use.call(director, "POST", "/api/inquiries", {
      ...inquiryInput(),
      ownerUserId: outsider.id,
    });
    expect(res.statusCode).toBe(400);
  });

  it("edits it in place: kept questions keep their ids, and a stale page is refused", async () => {
    const inquiry = await use.create(director);
    const [kept] = inquiry.questions;
    const edited = await use.call(
      director,
      "PUT",
      `/api/inquiries/${inquiry.id}`,
      asUpdate(inquiry, {
        title: "Renamed",
        questions: [{ ...kept!, prompt: "Your company" }],
      }),
    );
    expect(edited.statusCode).toBe(200);
    expect(edited.json()).toMatchObject({ title: "Renamed", slug: inquiry.slug, version: 2 });
    expect(edited.json().questions).toEqual([{ ...kept, prompt: "Your company" }]);
    const stale = await use.call(
      director,
      "PUT",
      `/api/inquiries/${inquiry.id}`,
      asUpdate(inquiry),
    );
    expect(stale.statusCode).toBe(409);
  });

  it("keeps an unchanged closing day that has passed", async () => {
    const inquiry = await use.create(director);
    await withTenant(owner.db, acmeId, (tx) =>
      tx.update(inquiries).set({ closesOn: "2020-01-01" }).where(eq(inquiries.id, inquiry.id)),
    );
    const ended = (await use.call(director, "GET", `/api/inquiries/${inquiry.id}`)).json();
    expect(ended.takingAnswers).toBe(false);
    const res = await use.call(
      director,
      "PUT",
      `/api/inquiries/${inquiry.id}`,
      asUpdate(ended, { title: "Still ended" }),
    );
    expect(res.statusCode).toBe(200);
  });
});

describe("the list", () => {
  it("filters by whether it takes answers, by owner and by title or reference", async () => {
    const open = await use.create(director, { title: "Ramadan brief", reference: "RMD-27" });
    const closed = await use.create(director, { title: "Old quote", takingAnswers: false });
    const ids = (p: InquiryPage) => p.items.map((item) => item.id);
    expect(ids(await page(director, "?status=open"))).toContain(open.id);
    expect(ids(await page(director, "?status=open"))).not.toContain(closed.id);
    expect(ids(await page(director, "?status=closed"))).toContain(closed.id);
    expect(ids(await page(director, "?q=rmd-2"))).toEqual([open.id]);
    expect(ids(await page(director, `?owner=${open.owner.id}`))).toContain(open.id);
    const listed = await page(director);
    expect(listed.canManage).toBe(true);
    expect(listed.stats.takingAnswers).toBeGreaterThan(0);
    expect(listed.owners).toContainEqual(open.owner);
  });
});

describe("closing, copying and deleting", () => {
  it("closes and reopens", async () => {
    const inquiry = await use.create(director);
    const closed = await use.call(director, "POST", `/api/inquiries/${inquiry.id}/status`, {
      status: "closed",
    });
    expect(closed.json()).toMatchObject({ status: "closed", takingAnswers: false });
    const open = await use.call(director, "POST", `/api/inquiries/${inquiry.id}/status`, {
      status: "open",
    });
    expect(open.json()).toMatchObject({ status: "open", takingAnswers: true });
  });

  it("copies it closed, with a free link and new question ids", async () => {
    const inquiry = await use.create(director);
    const res = await use.call(director, "POST", `/api/inquiries/${inquiry.id}/duplicate`);
    expect(res.statusCode).toBe(201);
    const copy = res.json();
    expect(copy).toMatchObject({
      title: inquiry.title,
      status: "closed",
      slug: `${inquiry.slug}-copy`,
    });
    expect(copy.questions.map((q: { prompt: string }) => q.prompt)).toEqual(
      inquiry.questions.map((q) => q.prompt),
    );
    expect(copy.questions[0].id).not.toBe(inquiry.questions[0]!.id);
    const again = (
      await use.call(director, "POST", `/api/inquiries/${inquiry.id}/duplicate`)
    ).json();
    expect(again.slug).toBe(`${inquiry.slug}-copy-2`);
  });

  it("deletes it, and then it is not found", async () => {
    const inquiry = await use.create(director);
    expect((await use.call(director, "DELETE", `/api/inquiries/${inquiry.id}`)).statusCode).toBe(
      204,
    );
    expect((await use.call(director, "GET", `/api/inquiries/${inquiry.id}`)).statusCode).toBe(404);
    expect((await use.call(director, "DELETE", `/api/inquiries/${inquiry.id}`)).statusCode).toBe(
      404,
    );
    expect((await use.call(director, "GET", "/api/inquiries/not-a-uuid")).statusCode).toBe(404);
  });
});

describe("rights", () => {
  it("let an account manager read but not build, and keep the page from an admin", async () => {
    const inquiry = await use.create(director);
    const read = await page(manager);
    expect(read.canManage).toBe(false);
    expect((await use.call(manager, "GET", `/api/inquiries/${inquiry.id}`)).json().canManage).toBe(
      false,
    );
    const attempts = await Promise.all([
      use.call(manager, "POST", "/api/inquiries", {
        ...inquiryInput(),
        ownerUserId: inquiry.owner.id,
      }),
      use.call(manager, "PUT", `/api/inquiries/${inquiry.id}`, asUpdate(inquiry)),
      use.call(manager, "POST", `/api/inquiries/${inquiry.id}/status`, { status: "closed" }),
      use.call(manager, "POST", `/api/inquiries/${inquiry.id}/duplicate`),
      use.call(manager, "DELETE", `/api/inquiries/${inquiry.id}`),
      use.call(manager, "GET", "/api/inquiries/owners"),
    ]);
    expect(attempts.map((res) => res.statusCode)).toEqual(attempts.map(() => 403));
    expect((await use.call(admin, "GET", "/api/inquiries")).statusCode).toBe(403);
  });
});
