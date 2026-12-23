import { describe, expect, it } from "vitest";
import type { FormDetail } from "@cpsdesk/contracts";
import { auditEvents, eq, withTenant } from "@cpsdesk/db";
import { question, simple } from "../support/form-fixtures";
import { PDF } from "../support/library-fixtures";
import type { MemoryObjectStore } from "../support/memory-object-store";
import { reviewFixture } from "./review-fixture";

const fixture = reviewFixture();

const firstQuestion = (form: FormDetail) => form.sections[0]!.questions[0]!.id;

function remove(cookie: string, form: Pick<FormDetail, "id" | "version">, body = {}) {
  return fixture().f.call(cookie, "DELETE", `/api/forms/${form.id}`, {
    version: form.version,
    confirm: "DELETE",
    ...body,
  });
}

async function answered(cookie: string) {
  const { use, reviewer, act, latest, client } = fixture();
  let form = await use.create(cookie);
  if (form.status === "review") {
    await act(reviewer.cookie, form, "approve");
    form = await latest(form.id);
  }
  const answer = { questionId: firstQuestion(form), value: { text: "Private sofas" } };
  expect((await use.submit(client, form, [answer])).statusCode).toBe(204);
  return latest(form.id);
}

describe("deleting an unanswered form", () => {
  it.each(["review", "returned", "with_client", "withdrawn"] as const)(
    "lets its author delete one that is %s",
    async (status) => {
      const { f, use, reviewer, author, act, latest, director } = fixture();
      const form = await use.create(author.cookie);
      if (status === "returned") await act(reviewer.cookie, form, "return", { note: "More" });
      if (status === "with_client") await act(reviewer.cookie, form, "approve");
      if (status === "withdrawn") await act(author.cookie, form, "withdraw");
      const seen = await latest(form.id);
      expect(seen.status).toBe(status);
      expect((await remove(author.cookie, seen)).statusCode).toBe(204);
      expect((await f.call(director, "GET", `/api/forms/${form.id}`)).statusCode).toBe(404);
    },
  );

  it("lets a reviewer delete another person's", async () => {
    const { f, use, reviewer, author } = fixture();
    await f.grant(reviewer.id, "forms.review");
    const form = await use.create(author.cookie);
    expect((await remove(reviewer.cookie, form)).statusCode).toBe(204);
  });

  it("asks for the typed word and hides forms the person can't open", async () => {
    const { f, use, author } = fixture();
    const form = await use.create(author.cookie);
    const other = await f.staff("admin", "Olga Other");
    expect((await remove(author.cookie, form, { confirm: "delete" })).statusCode).toBe(400);
    expect((await remove(other.cookie, form)).statusCode).toBe(404);
  });
});

describe("deleting an answered form", () => {
  it("is for its author and the Director, not for a reviewer", async () => {
    const { reviewer, author, director } = fixture();
    const first = await answered(author.cookie);
    expect((await remove(reviewer.cookie, first)).statusCode).toBe(403);
    expect((await remove(author.cookie, first)).statusCode).toBe(204);
    const second = await answered(author.cookie);
    expect((await remove(director, second)).statusCode).toBe(204);
  });

  it("stops when the answer arrived after the person looked", async () => {
    const { use, director, reviewer, client, latest } = fixture();
    const seen = await use.create(director);
    const answer = { questionId: firstQuestion(seen), value: { text: "Just in time" } };
    expect((await use.submit(client, seen, [answer])).statusCode).toBe(204);
    for (const cookie of [director, reviewer.cookie]) {
      const res = await remove(cookie, seen);
      expect(res.statusCode).toBe(409);
      expect(res.json().error.code).toBe("form_changed");
    }
    expect((await latest(seen.id)).status).toBe("completed");
  });

  it("takes its files, unlinks its notices and records who did it without the answers", async () => {
    const { testApp, f, use, director, client } = fixture();
    const store = testApp.store as MemoryObjectStore;
    const form = await use.create(director, { sections: simple(question({ type: "file" })) });
    const questionId = firstQuestion(form);
    const file = { name: "private.pdf", content: PDF };
    const { id: fileId } = (await use.uploadFile(client, form.id, questionId, file)).json();
    await use.submit(client, form, [{ questionId, value: { fileId } }]);
    const seen = await use.detail(director, form.id);
    const stored = () => [...store.objects.keys()].filter((key) => key.includes(form.id));
    expect(stored()).toHaveLength(1);

    expect((await remove(director, seen)).statusCode).toBe(204);
    expect(stored()).toHaveLength(0);
    const notices = (await f.call(client, "GET", "/api/notifications")).json().items;
    expect(notices.find((n: { target: { id: string } }) => n.target.id === form.id)).toMatchObject({
      gone: true,
    });
    const [event] = await withTenant(f.owner.db, f.acmeId, (tx) =>
      tx.select().from(auditEvents).where(eq(auditEvents.action, "form.deleted")),
    ).then((rows) => rows.filter((row) => row.targetId === form.id));
    expect(event!.before).toEqual({
      title: form.title,
      company: form.client.name,
      status: "completed",
    });
  });
});
