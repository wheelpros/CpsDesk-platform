import { describe, expect, it } from "vitest";
import {
  activity,
  call,
  createOwn,
  inDays,
  NO_ANSWERS,
  ok,
  open,
  ownBody,
  requestBody,
  requestOne,
  reportsTestbed,
} from "./reports-testbed";

const bed = reportsTestbed();

describe("an own report", () => {
  it("is made with its answers, once per form", async () => {
    const body = ownBody(bed, {
      activities: [activity("Call the clients", { status: "done", outcome: "All reached" })],
      endOfDay: { ...NO_ANSWERS, challenges: "Prices", challengePriority: "high" },
      idempotencyKey: crypto.randomUUID(),
    });
    const { id } = await ok(bed, bed.as.manager, "POST", "", body);
    expect((await ok(bed, bed.as.manager, "POST", "", body)).id).toBe(id);
    expect(await open(bed, bed.as.manager, id)).toMatchObject({
      stage: "progress",
      requestedBy: null,
      dueDate: null,
      needsHelp: true,
      progress: { done: 1, total: 1 },
      endOfDay: { challenges: "Prices", challengePriority: "high" },
      reviewers: [{ id: bed.ids.superAdmin }],
    });
  });

  it("needs reports.self, and reviewers who may review", async () => {
    expect((await call(bed, bed.as.admin, "POST", "", ownBody(bed))).statusCode).toBe(403);
    for (const reviewerIds of [[bed.ids.manager], [bed.ids.admin], [crypto.randomUUID()]]) {
      const res = await call(bed, bed.as.manager, "POST", "", ownBody(bed, { reviewerIds }));
      expect(res.statusCode).toBe(400);
    }
  });

  it("stays with its author until it is sent", async () => {
    const id = await createOwn(bed, bed.as.manager);
    for (const cookie of [bed.as.superAdmin, bed.as.director]) {
      expect((await call(bed, cookie, "GET", `/${id}`)).statusCode).toBe(404);
    }
    await ok(bed, bed.as.manager, "POST", `/${id}/send`);
    expect((await open(bed, bed.as.superAdmin, id)).stage).toBe("review");
  });

  it("is edited whole while it is a draft, and refuses a stale form", async () => {
    const id = await createOwn(bed, bed.as.manager);
    const before = await open(bed, bed.as.manager, id);
    const [first, second] = before.activities;
    const edit = ownBody(bed, {
      title: "Renewals, December",
      reviewerIds: [bed.ids.director],
      activities: [activity("New one"), { ...activity(second.title), id: second.id }],
      version: before.version,
    });
    const after = await ok(bed, bed.as.manager, "PUT", `/${id}`, edit);
    expect(after.title).toBe("Renewals, December");
    expect(after.activities.map((a: { title: string }) => a.title)).toEqual([
      "New one",
      second.title,
    ]);
    expect(after.activities[1].id).toBe(second.id);
    expect(after.activities.map((a: { id: string }) => a.id)).not.toContain(first.id);
    expect(after.reviewers.map((r: { id: string }) => r.id)).toEqual([bed.ids.director]);
    const stale = await call(bed, bed.as.manager, "PUT", `/${id}`, edit);
    expect(stale.statusCode).toBe(409);
    expect(stale.json().error.code).toBe("report_changed");
  });

  it("brings what was left undone on the last sent report", async () => {
    const { id: author, cookie } = await bed.f.staff("account_manager", "Lina Farouk");
    expect(author).toBeTruthy();
    expect((await ok(bed, cookie, "GET", "/unfinished")).items).toEqual([]);
    const id = await createOwn(bed, cookie, {
      activities: [activity("Finished", { status: "done" }), activity("Left over")],
    });
    await ok(bed, cookie, "POST", `/${id}/send`);
    expect((await ok(bed, cookie, "GET", "/unfinished")).items).toEqual([
      { title: "Left over", details: null },
    ]);
  });
});

describe("a requested report", () => {
  it("goes to each person as a copy of their own, once per form", async () => {
    const body = requestBody(bed, {
      personIds: [bed.ids.admin, bed.ids.manager],
      idempotencyKey: crypto.randomUUID(),
    });
    const { ids } = await ok(bed, bed.as.director, "POST", "/requests", body);
    expect(ids).toHaveLength(2);
    const again = await ok(bed, bed.as.director, "POST", "/requests", body);
    expect([...again.ids].sort()).toEqual([...ids].sort());
    const copies = await Promise.all(ids.map((id: string) => open(bed, bed.as.director, id)));
    expect(new Set(copies.map((copy) => copy.author.id))).toEqual(
      new Set([bed.ids.admin, bed.ids.manager]),
    );
    expect(copies[0]).toMatchObject({
      stage: "todo",
      requestedBy: { id: bed.ids.director },
      reviewers: [{ id: bed.ids.director }],
    });
  });

  it("needs reports.create, people other than the requester and a day still to come", async () => {
    const post = (cookie: string, overrides = {}) =>
      call(bed, cookie, "POST", "/requests", requestBody(bed, overrides));
    expect((await post(bed.as.manager)).statusCode).toBe(403);
    expect((await post(bed.as.director, { personIds: [bed.ids.director] })).statusCode).toBe(400);
    expect((await post(bed.as.director, { personIds: [] })).statusCode).toBe(400);
    expect((await post(bed.as.director, { dueDate: inDays(-2) })).statusCode).toBe(400);
    expect((await post(bed.as.director, { activities: [] })).statusCode).toBe(400);
  });

  it("changes its plan around what the author has worked on", async () => {
    const id = await requestOne(bed, { personIds: [bed.ids.manager] });
    const asked = await open(bed, bed.as.director, id);
    const [started, untouched] = asked.activities;
    await ok(bed, bed.as.manager, "PUT", `/${id}/activities/${started.id}`, {
      status: "done",
      outcome: "Sorted",
    });
    await ok(bed, bed.as.manager, "POST", `/${id}/activities`, { title: "Mine", details: null });

    const plan = (activities: object[]) => ({
      title: "Week 51",
      dueDate: inDays(3),
      activities,
      version: asked.version,
    });
    const dropped = await call(
      bed,
      bed.as.director,
      "PUT",
      `/${id}/plan`,
      plan([{ id: untouched.id, title: untouched.title, details: null }]),
    );
    expect(dropped.json().error.code).toBe("activity_started");

    const kept = { id: started.id, title: started.title, details: "More detail" };
    const changed = await ok(
      bed,
      bed.as.director,
      "PUT",
      `/${id}/plan`,
      plan([{ title: "Added later", details: null }, kept]),
    );
    expect(changed.activities.map((a: { title: string }) => a.title)).toEqual([
      "Added later",
      started.title,
      "Mine",
    ]);
    expect(changed.activities[1]).toMatchObject({ status: "done", outcome: "Sorted" });
  });

  it("is never planned by its author, nor an own report by its plan route", async () => {
    const id = await requestOne(bed, { personIds: [bed.ids.manager] });
    const { version } = await open(bed, bed.as.manager, id);
    expect(
      (await call(bed, bed.as.manager, "PUT", `/${id}`, { ...ownBody(bed), version })).statusCode,
    ).toBe(403);
    const { title, dueDate, activities } = requestBody(bed);
    const plan = { title, dueDate, activities, version };
    const res = await call(bed, bed.as.manager, "PUT", `/${id}/plan`, plan);
    expect(res.statusCode).toBe(403);
  });

  it("is withdrawn only before work starts, and an own draft any time before sending", async () => {
    const fresh = await requestOne(bed);
    expect((await call(bed, bed.as.admin, "DELETE", `/${fresh}`)).statusCode).toBe(403);
    expect((await call(bed, bed.as.director, "DELETE", `/${fresh}`)).statusCode).toBe(204);
    expect((await call(bed, bed.as.admin, "GET", `/${fresh}`)).statusCode).toBe(404);

    const started = await requestOne(bed);
    await ok(bed, bed.as.admin, "PUT", `/${started}/end-of-day`, {
      ...NO_ANSWERS,
      outstanding: "Some",
    });
    expect((await call(bed, bed.as.director, "DELETE", `/${started}`)).statusCode).toBe(409);

    const own = await createOwn(bed, bed.as.manager, {
      activities: [activity("Begun", { status: "in_progress" })],
    });
    expect((await call(bed, bed.as.manager, "DELETE", `/${own}`)).statusCode).toBe(204);
  });
});
