import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { InquiryDetail } from "@cpsdesk/contracts";
import {
  createDb,
  eq,
  inquiries,
  inquiryLeadAnswers,
  inquiryLeads,
  withTenant,
  type Db,
} from "@cpsdesk/db";
import { asUpdate, inquiryFixtures } from "../support/inquiry-fixtures";
import { agencyIdOf } from "../support/people";
import {
  freshAddress,
  hostOf,
  originOf,
  signIn,
  startTestApp,
  type TestApp,
} from "../support/test-app";

let testApp: TestApp;
let use: ReturnType<typeof inquiryFixtures>;
let director: string;
let owner: { db: Db; pool: { end: () => Promise<void> } };
let acmeId: string;

beforeAll(async () => {
  testApp = await startTestApp();
  use = inquiryFixtures(testApp);
  director = await signIn(testApp.app, "acme");
  owner = createDb(testApp.database.ownerUrl, 1);
  acmeId = await agencyIdOf(testApp.app, "acme");
}, 240_000);

afterAll(async () => {
  await owner?.pool.end();
  await testApp?.close();
});

/** Anyone holding the link, from their own address unless one is given. */
const visitor = (method: "GET" | "POST", url: string, payload?: object, from = freshAddress()) =>
  testApp.app.inject({
    method,
    url: `/api/public/inquiries/${url}`,
    payload,
    remoteAddress: from,
    headers: { host: hostOf("acme"), origin: originOf("acme") },
  });

const A_MINUTE_AGO = () => Date.now() - 60_000;

function leadFor(inquiry: InquiryDetail, input: object = {}) {
  const [company, goal] = inquiry.questions;
  return {
    name: "Sam Lee",
    email: "sam@example.com",
    startedAt: A_MINUTE_AGO(),
    answers: { [company!.id]: "Northwind", [goal!.id]: ["Brand"] },
    ...input,
  };
}

const leadsOf = (inquiryId: string) =>
  withTenant(owner.db, acmeId, (tx) =>
    tx.select().from(inquiryLeads).where(eq(inquiryLeads.inquiryId, inquiryId)),
  );

const answersOf = (leadId: string) =>
  withTenant(owner.db, acmeId, (tx) =>
    tx
      .select()
      .from(inquiryLeadAnswers)
      .where(eq(inquiryLeadAnswers.leadId, leadId))
      .orderBy(inquiryLeadAnswers.position),
  );

describe("an open inquiry's link", () => {
  it("shows the form and nothing staff-only", async () => {
    const inquiry = await use.create(director, { intro: "Tell us about you." });
    const res = await visitor("GET", inquiry.slug);
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({
      state: "open",
      title: inquiry.title,
      intro: "Tell us about you.",
      emailRule: "required",
      phoneRule: "optional",
      questions: inquiry.questions,
    });
  });

  it("takes a lead with its answers and thanks the visitor", async () => {
    const inquiry = await use.create(director);
    const res = await visitor("POST", `${inquiry.slug}/leads`, leadFor(inquiry));
    expect(res.statusCode).toBe(201);
    expect(res.json()).toEqual({ thankYou: "Thanks, we'll call you." });

    const [lead] = await leadsOf(inquiry.id);
    expect(lead).toMatchObject({
      name: "Sam Lee",
      email: "sam@example.com",
      phone: null,
      status: "new",
      source: "web",
    });
    const answers = await answersOf(lead!.id);
    expect(answers.map((a) => [a.prompt, a.text, a.choices])).toEqual([
      ["Company name", "Northwind", null],
      ["What should grow first?", null, ["Brand"]],
    ]);
  });

  it("refuses answers that break the inquiry's rules", async () => {
    const inquiry = await use.create(director);
    const [company, goal] = inquiry.questions;
    const cases = [
      [{ email: "" }, "email: required"],
      [{ answers: { [goal!.id]: ["Brand"] } }, `answers.${company!.id}: required`],
      [{ answers: { [company!.id]: "N", [goal!.id]: ["Sales", "Brand"] } }, "choose one"],
    ] as const;
    for (const [input, message] of cases) {
      const res = await visitor("POST", `${inquiry.slug}/leads`, leadFor(inquiry, input));
      expect(res.statusCode).toBe(400);
      expect(res.json().error.message).toContain(message);
    }
    expect(await leadsOf(inquiry.id)).toHaveLength(0);
  });

  it("thanks a robot and a too-quick sender without keeping anything", async () => {
    const inquiry = await use.create(director);
    for (const input of [{ website: "https://spam.example" }, { startedAt: Date.now() }]) {
      const res = await visitor("POST", `${inquiry.slug}/leads`, leadFor(inquiry, input));
      expect(res.statusCode).toBe(201);
      expect(res.json()).toEqual({ thankYou: "Thanks, we'll call you." });
    }
    expect(await leadsOf(inquiry.id)).toHaveLength(0);
  });

  it("keeps a lead's answers word for word after the question is edited away", async () => {
    const inquiry = await use.create(director);
    await visitor("POST", `${inquiry.slug}/leads`, leadFor(inquiry));
    const edited = asUpdate(inquiry, { questions: [inquiry.questions[1]!] });
    expect(
      (await use.call(director, "PUT", `/api/inquiries/${inquiry.id}`, edited)).statusCode,
    ).toBe(200);
    const [lead] = await leadsOf(inquiry.id);
    const answers = await answersOf(lead!.id);
    expect(answers[0]).toMatchObject({
      questionId: null,
      prompt: "Company name",
      text: "Northwind",
    });
  });
});

describe("a link that isn't taking answers", () => {
  it("shows only the title once closed and refuses new leads", async () => {
    const inquiry = await use.create(director, { takingAnswers: false });
    expect((await visitor("GET", inquiry.slug)).json()).toEqual({
      state: "closed",
      title: inquiry.title,
    });
    const res = await visitor("POST", `${inquiry.slug}/leads`, leadFor(inquiry));
    expect(res.statusCode).toBe(409);
    expect(res.json().error.code).toBe("inquiry_closed");
  });

  it("closes on its own after the closing date", async () => {
    const inquiry = await use.create(director);
    await withTenant(owner.db, acmeId, (tx) =>
      tx.update(inquiries).set({ closesOn: "2020-01-01" }).where(eq(inquiries.id, inquiry.id)),
    );
    expect((await visitor("GET", inquiry.slug)).json().state).toBe("closed");
    expect((await visitor("POST", `${inquiry.slug}/leads`, leadFor(inquiry))).statusCode).toBe(409);
  });

  it("is the same 404 when unknown or malformed", async () => {
    for (const slug of ["no-such-form", "Not%20A%20Slug", "x".repeat(80)]) {
      expect((await visitor("GET", slug)).statusCode).toBe(404);
    }
  });
});

describe("the answer limit", () => {
  it("stops one address after ten answers a minute", async () => {
    const inquiry = await use.create(director);
    const from = freshAddress();
    const statuses: number[] = [];
    for (let i = 0; i < 11; i += 1) {
      const res = await visitor("POST", `${inquiry.slug}/leads`, leadFor(inquiry), from);
      statuses.push(res.statusCode);
    }
    expect(statuses.slice(0, 10).every((status) => status === 201)).toBe(true);
    expect(statuses[10]).toBe(429);
  });
});
