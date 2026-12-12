import { describe, expect, it } from "vitest";
import {
  activity,
  call,
  createOwn,
  NO_ANSWERS,
  ok,
  open,
  requestOne,
  reportsTestbed,
} from "./reports-testbed";

const bed = reportsTestbed();

describe("filling in a report", () => {
  it("starts on the first save and leaves the plan's version alone", async () => {
    const id = await requestOne(bed);
    const before = await open(bed, bed.as.admin, id);
    expect(before).toMatchObject({
      stage: "todo",
      can: { send: true, writeEndOfDay: true, addActivity: false, edit: false, review: false },
    });
    const saved = await ok(
      bed,
      bed.as.admin,
      "PUT",
      `/${id}/activities/${before.activities[0].id}`,
      { status: "follow_up", outcome: "Half of it" },
    );
    expect(saved).toMatchObject({ stage: "progress", version: before.version });
    expect(saved.activities[0]).toMatchObject({ status: "follow_up", outcome: "Half of it" });
    expect(saved.history.map((e: { kind: string }) => e.kind)).toEqual(["started", "requested"]);
  });

  it("belongs to the author alone", async () => {
    const id = await requestOne(bed);
    const { activities } = await open(bed, bed.as.director, id);
    const work = { status: "done", outcome: null };
    const path = `/${id}/activities/${activities[0].id}`;
    expect((await call(bed, bed.as.director, "PUT", path, work)).statusCode).toBe(403);
    expect((await call(bed, bed.as.manager, "PUT", path, work)).statusCode).toBe(404);
    expect((await call(bed, bed.as.director, "POST", `/${id}/send`)).statusCode).toBe(403);
  });

  it("lets holders of reports.self add activities, and take back only those", async () => {
    const id = await requestOne(bed, { personIds: [bed.ids.manager] });
    const add = (cookie: string, reportId: string) =>
      call(bed, cookie, "POST", `/${reportId}/activities`, { title: "Extra", details: null });
    const added = await add(bed.as.manager, id);
    expect(added.statusCode).toBe(201);
    const [planned, , extra] = added.json().activities;
    expect([planned.canRemove, extra.canRemove]).toEqual([false, true]);
    const remove = (activityId: string) =>
      call(bed, bed.as.manager, "DELETE", `/${id}/activities/${activityId}`);
    expect((await remove(planned.id)).statusCode).toBe(400);
    expect((await remove(extra.id)).json().activities).toHaveLength(2);
    expect((await add(bed.as.admin, await requestOne(bed))).statusCode).toBe(403);
  });

  it("stops at thirty activities", async () => {
    const id = await createOwn(bed, bed.as.manager, {
      activities: Array.from({ length: 30 }, (_, i) => activity(`Activity ${i + 1}`)),
    });
    const res = await call(bed, bed.as.manager, "POST", `/${id}/activities`, {
      title: "One more",
      details: null,
    });
    expect(res.statusCode).toBe(409);
  });
});

describe("sending a report", () => {
  it("needs an activity, a reviewer and a priority for a challenge", async () => {
    const send = async (overrides: Record<string, unknown>) => {
      const id = await createOwn(bed, bed.as.manager, overrides);
      return (await call(bed, bed.as.manager, "POST", `/${id}/send`)).statusCode;
    };
    expect(await send({ activities: [] })).toBe(400);
    expect(await send({ reviewerIds: [] })).toBe(400);
    expect(await send({ endOfDay: { ...NO_ANSWERS, challenges: "Stuck" } })).toBe(400);
    expect(await send({})).toBe(200);
  });

  it("closes the report to its author and to the plan", async () => {
    const id = await requestOne(bed);
    const sent = await ok(bed, bed.as.admin, "POST", `/${id}/send`);
    expect(sent).toMatchObject({
      stage: "review",
      can: { send: false, writeEndOfDay: false, addFiles: true, removeFiles: false },
    });
    const work = { status: "done", outcome: null };
    const path = `/${id}/activities/${sent.activities[0].id}`;
    for (const res of [
      await call(bed, bed.as.admin, "PUT", path, work),
      await call(bed, bed.as.admin, "PUT", `/${id}/end-of-day`, NO_ANSWERS),
      await call(bed, bed.as.admin, "POST", `/${id}/send`),
      await call(bed, bed.as.director, "DELETE", `/${id}`),
    ]) {
      expect(res.statusCode).toBe(409);
      expect(res.json().error.code).toBe("report_changed");
    }
  });
});
