import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { DEMO_PASSWORD, demoEmail } from "@cpsdesk/db";
import { formFixtures } from "../support/form-fixtures";
import { joinedThroughGoogle } from "../support/google-only";
import { inquiryFixtures } from "../support/inquiry-fixtures";
import { signInAs } from "../support/people";
import { projectFixtures, type ProjectFixtures } from "../support/project-fixtures";
import { signIn, startTestApp, type TestApp } from "../support/test-app";

let testApp: TestApp;
let f: ProjectFixtures;
let forms: ReturnType<typeof formFixtures>;
let inquiries: ReturnType<typeof inquiryFixtures>;
let director: string;
let client: string;
let teammate: string;

beforeAll(async () => {
  testApp = await startTestApp();
  f = await projectFixtures(testApp);
  forms = formFixtures(testApp, f);
  inquiries = inquiryFixtures(testApp);
  director = await signIn(testApp.app, "acme");
  client = await signInAs(testApp.app, "client");
  teammate = await signIn(testApp.app, "acme", DEMO_PASSWORD, "teammate@acme.test");
}, 240_000);

afterAll(async () => {
  await f?.close();
  await testApp?.close();
});

type Notice = {
  type: string;
  params: Record<string, string>;
  target: { id: string };
  gone: boolean;
};
const noticesOf = async (cookie: string): Promise<Notice[]> =>
  (await f.call(cookie, "GET", "/api/notifications")).json().items;

describe("forms", () => {
  it("tell the client's owner a form is waiting, and the author once it is answered", async () => {
    const form = await forms.create(director, { title: "Kick-off questions" });
    expect((await noticesOf(client))[0]).toMatchObject({
      type: "forms.released",
      params: { title: "Kick-off questions" },
      target: { id: form.id },
    });

    const [first] = form.sections[0]!.questions;
    const answer = { questionId: first!.id, value: { text: "Sofas" } };
    expect((await forms.submit(client, form, [answer])).statusCode).toBe(204);
    expect((await noticesOf(director))[0]).toMatchObject({
      type: "forms.answered",
      params: { title: "Kick-off questions", actor: expect.any(String) },
    });
  });

  it("still email teammates, who have no notifications", async () => {
    const before = testApp.mail.sent.length;
    await forms.create(director, { title: "Teammates hear by email" });
    await testApp.mailSettled();
    const to = testApp.mail.sent.slice(before).map((mail) => mail.to);
    expect(to).toContain("teammate@acme.test");
    expect((await f.call(teammate, "GET", "/api/notifications")).statusCode).toBe(403);
  });

  it("skip the email for someone who turned forms email off, not the notification", async () => {
    await f.call(client, "PUT", "/api/notifications/preferences", {
      categories: [{ category: "forms", email: false, push: true }],
      sound: true,
    });
    const before = testApp.mail.sent.length;
    await forms.create(director, { title: "No email please" });
    await testApp.mailSettled();
    const to = testApp.mail.sent.slice(before).map((mail) => mail.to);
    expect(to).not.toContain(demoEmail("client", "acme"));
    expect((await noticesOf(client))[0]!.params.title).toBe("No email please");
  });
});

describe("people who joined through Google", () => {
  it("hear about a form waiting for their company", async () => {
    await joinedThroughGoogle(f.owner.db, f.acmeId, "teammate@acme.test");
    const before = testApp.mail.sent.length;
    await forms.create(director, { title: "For Google people too" });
    await testApp.mailSettled();
    const to = testApp.mail.sent.slice(before).map((mail) => mail.to);
    expect(to).toContain("teammate@acme.test");
  });

  it("hear about new leads on their inquiries", async () => {
    const inquiryOwner = demoEmail("account_manager", "acme");
    const manager = await signInAs(testApp.app, "account_manager");
    await joinedThroughGoogle(f.owner.db, f.acmeId, inquiryOwner);
    const inquiry = await inquiries.create(director, {
      title: "Google owner",
      ownerUserId: await inquiries.idOf(manager),
    });
    await inquiries.submit(inquiry);
    await testApp.mailSettled();
    expect((await noticesOf(manager))[0]).toMatchObject({
      type: "leads.new",
      params: { inquiry: "Google owner" },
    });
    expect(testApp.mail.lastTo(inquiryOwner)?.subject).toContain("Google owner");
  });
});

describe("leads", () => {
  it("tell the inquiry's owner, and stop linking once the lead is deleted", async () => {
    const inquiry = await inquiries.create(director, { title: "Website enquiry" });
    await inquiries.submit(inquiry);
    const [notice] = await noticesOf(director);
    expect(notice).toMatchObject({
      type: "leads.new",
      params: { inquiry: "Website enquiry", name: "Sam Lee" },
    });

    await f.call(director, "DELETE", `/api/inquiries/leads/${notice!.target.id}`);
    const after = (await noticesOf(director)).find((n) => n.target.id === notice!.target.id);
    expect(after?.gone).toBe(true);
  });
});
