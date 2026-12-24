import { describe, expect, it } from "vitest";
import { clientFormPageSchema } from "@cpsdesk/contracts";
import { auditEvents, clientStaff, eq, forms, users, withTenant } from "@cpsdesk/db";
import { signIn } from "../support/test-app";
import { reviewFixture } from "./review-fixture";

const fixture = reviewFixture();

describe("review permission changes", () => {
  it.each(["approve", "return"] as const)(
    "refuses %s after review access is removed",
    async (action) => {
      const { f, use, act, latest, client, testApp } = fixture();
      const writer = await f.staff("admin", "Pat Writer");
      await use.assign(writer.id, f.northwind);
      const form = await use.create(writer.cookie);
      await f.grant(writer.id, "forms.review");
      expect((await use.detail(writer.cookie, form.id)).can.review).toBe(true);
      await f.grant(writer.id, "forms.review", false);
      await testApp.mailSettled();
      const before = testApp.mail.sent.length;

      const decision = await act(
        writer.cookie,
        form,
        action,
        action === "return" ? { note: "More" } : {},
      );
      expect(decision.statusCode).toBe(403);
      expect(await latest(form.id)).toMatchObject({
        version: form.version,
        status: "review",
        released: false,
        reviewNote: null,
      });
      expect((await f.call(client, "GET", `/api/me/forms/${form.id}`)).statusCode).toBe(404);
      await testApp.mailSettled();
      expect(testApp.mail.sent).toHaveLength(before);
      const rows = await withTenant(f.owner.db, f.acmeId, (tx) =>
        tx.select().from(auditEvents).where(eq(auditEvents.targetId, form.id)),
      );
      expect(rows.map((row) => row.action)).toEqual(["form.created"]);
    },
  );
});

describe("withdrawing", () => {
  it("keeps the form, off the list unless asked for, and out of the client's reach", async () => {
    const { f, use, director, client, save, act, latest } = fixture();
    const form = await use.create(director);
    expect((await act(director, form, "withdraw")).statusCode).toBe(204);
    expect((await f.call(client, "GET", `/api/me/forms/${form.id}`)).statusCode).toBe(404);
    expect((await use.list(director)).items.map((i) => i.id)).not.toContain(form.id);
    const withdrawn = await use.list(director, "?status=withdrawn");
    expect(withdrawn.items.map((i) => i.id)).toContain(form.id);
    const after = await latest(form.id);
    expect(after.can).toEqual({
      edit: false,
      review: false,
      withdraw: false,
      delete: true,
      sendAgain: true,
      readResponse: false,
    });
    expect((await act(director, after, "withdraw")).statusCode).toBe(409);
    expect((await save(director, after)).statusCode).toBe(409);
  });
});

describe("the record and the mail", () => {
  it("audits every step", async () => {
    const { f, use, reviewer, author, save, act, latest } = fixture();
    const form = await use.create(author.cookie);
    await act(reviewer.cookie, form, "return", { note: "More" });
    await save(author.cookie, await latest(form.id));
    await act(reviewer.cookie, await latest(form.id), "approve");
    await act(author.cookie, await latest(form.id), "withdraw");
    const rows = await withTenant(f.owner.db, f.acmeId, (tx) =>
      tx.select().from(auditEvents).where(eq(auditEvents.targetId, form.id)),
    );
    expect(rows.map((row) => row.action).sort()).toEqual([
      "form.approved",
      "form.created",
      "form.returned",
      "form.updated",
      "form.withdrawn",
    ]);
  });

  it("tells the reviewers, then the author and the client, without questions", async () => {
    const { testApp, use, reviewer, author, act } = fixture();
    const title = "Mail check";
    await testApp.mailSettled();
    const before = testApp.mail.sent.length;
    const form = await use.create(author.cookie, { title });
    await act(reviewer.cookie, form, "approve");
    await testApp.mailSettled();
    const sent = testApp.mail.sent.slice(before);
    const subjects = new Set(sent.map((mail) => mail.subject));
    expect(subjects).toEqual(
      new Set([
        `Form to review: ${title}`,
        `A form for you: ${title}`,
        `Your form was approved: ${title}`,
      ]),
    );
    expect(sent.some((mail) => mail.text.includes("What do you sell?"))).toBe(false);
    expect(new Set(sent.map((m) => `${m.to} ${m.subject}`)).size).toBe(sent.length);
  });

  it("says a released form was updated, not new", async () => {
    const { testApp, use, director, save } = fixture();
    const form = await use.create(director, { title: "Twice" });
    await testApp.mailSettled();
    const before = testApp.mail.sent.length;
    await save(director, form);
    await testApp.mailSettled();
    const subjects = testApp.mail.sent.slice(before).map((mail) => mail.subject);
    expect(new Set(subjects)).toEqual(new Set(["A form was updated: Twice"]));
  });
});

describe("when people or clients go", () => {
  it("hands a deleted colleague's forms to the Director", async () => {
    const { f, use, latest } = fixture();
    const leaver = await f.staff("admin", "Lea Leaver");
    await use.assign(leaver.id, f.northwind);
    const form = await use.create(leaver.cookie);
    await withTenant(f.owner.db, f.acmeId, (tx) => tx.delete(users).where(eq(users.id, leaver.id)));
    expect((await latest(form.id)).author.name).toBe("Acme Director");
  });

  it("stops someone who left the client's team from editing, not from seeing their own form", async () => {
    const { f, use, open, save } = fixture();
    const mover = await f.staff("admin", "Mo Mover");
    await use.assign(mover.id, f.northwind);
    const form = await use.create(mover.cookie);
    await withTenant(f.owner.db, f.acmeId, (tx) =>
      tx.delete(clientStaff).where(eq(clientStaff.userId, mover.id)),
    );
    expect((await open(mover.cookie, form.id)).json().can).toMatchObject({ edit: false });
    expect((await save(mover.cookie, form)).statusCode).toBe(403);
  });

  it("deletes a client's forms with the client", async () => {
    const { f, use, director } = fixture();
    const invite = await f.call(director, "POST", "/api/clients", {
      company: "Temporary Client",
      ownerName: "Temp Owner",
      ownerEmail: "temporary@client.test",
    });
    expect(invite.statusCode).toBe(201);
    const { id } = invite.json();
    const form = await use.create(director, { clientId: id });
    const profile = (await f.call(director, "GET", `/api/clients/${id}`)).json();
    const res = await f.call(director, "DELETE", `/api/clients/${id}`, {
      confirm: "DELETE",
      ownerEmail: profile.owner.email,
    });
    expect(res.statusCode).toBe(204);
    const rows = await withTenant(f.owner.db, f.acmeId, (tx) =>
      tx.select().from(forms).where(eq(forms.id, form.id)),
    );
    expect(rows).toEqual([]);
  });
});

describe("a client's profile", () => {
  const profile = async (cookie: string, query = "") => {
    const { f } = fixture();
    const res = await f.call(cookie, "GET", `/api/clients/${f.northwind}/forms${query}`);
    expect(res.statusCode).toBe(200);
    return clientFormPageSchema.parse(res.json());
  };

  it("lists every form, or only the answered ones", async () => {
    const { use, director, client } = fixture();
    const waiting = await use.create(director, { title: "Profile waiting" });
    const done = await use.create(director, { title: "Profile answered" });
    const answer = { questionId: done.sections[0]!.questions[0]!.id, value: { text: "Sofas" } };
    expect((await use.submit(client, done, [answer])).statusCode).toBe(204);
    const ids = (await profile(director)).items.map((i) => i.id);
    expect(ids).toEqual(expect.arrayContaining([waiting.id, done.id]));
    const responses = await profile(director, "?status=answered");
    expect(responses.items.map((i) => i.id)).not.toContain(waiting.id);
    expect(responses.items.find((item) => item.id === done.id)).toMatchObject({
      submittedBy: "Northwind Owner",
      client: { id: done.client.id },
      can: { delete: true, readResponse: true, edit: false, withdraw: false },
    });
    expect(responses.items.find((item) => item.id === done.id)?.version).toBe(
      (await use.detail(director, done.id)).version,
    );
  });

  it("offers what the Forms page offers", async () => {
    const { use, director, reviewer, author } = fixture();
    const form = await use.create(author.cookie, { title: "Profile actions" });
    for (const cookie of [director, reviewer.cookie]) {
      const row = (await profile(cookie)).items.find((item) => item.id === form.id);
      const { can, version } = await use.detail(cookie, form.id);
      expect(row).toMatchObject({ can, version });
      const listed = (await use.list(cookie, "?q=Profile%20actions")).items[0];
      expect(listed).toMatchObject({ can, version });
    }
  });

  it("follows the profile's own scope, and opening needs Forms", async () => {
    const { f, use, director } = fixture();
    const form = await use.create(director);
    const outsider = await f.staff("account_manager", "Una Outsider");
    const url = `/api/clients/${f.northwind}/forms`;
    expect((await f.call(outsider.cookie, "GET", url)).statusCode).toBe(404);
    await use.assign(outsider.id, f.northwind);
    await f.grant(outsider.id, "pages.forms", false);
    const page = await profile(outsider.cookie);
    expect(page.items.map((item) => item.id)).toContain(form.id);
    expect(page.items.every((item) => item.can === null)).toBe(true);
  });
});

describe("client form privacy", () => {
  it("keeps answers with the original client after a retired merge request", async () => {
    const { f, use, director, client, testApp } = fixture();
    const owner = await signIn(testApp.app, "acme", undefined, "blue-dune@acme.test");
    const form = await use.create(director, { clientId: f.blueDune, title: "Private feedback" });
    const questionId = form.sections[0]!.questions[0]!.id;
    const answer = { questionId, value: { text: "Coffee" } };
    expect((await use.submit(owner, form, [answer])).statusCode).toBe(204);
    expect((await f.call(client, "GET", `/api/me/forms/${form.id}`)).statusCode).toBe(404);
    const url = `/api/clients/${f.northwind}/merge`;
    const res = await f.call(director, "POST", url, { from: f.blueDune, confirm: "MERGE" });
    expect(res.statusCode).toBe(404);
    expect((await f.call(client, "GET", `/api/me/forms/${form.id}`)).statusCode).toBe(404);
    expect(await use.mine(owner, form.id)).toMatchObject({
      title: "Private feedback",
      status: "answered",
      response: { submittedBy: "Blue Dune Owner", answers: [{ questionId, text: "Coffee" }] },
    });
  });
});
