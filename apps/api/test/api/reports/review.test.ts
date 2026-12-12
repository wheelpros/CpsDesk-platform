import { describe, expect, it } from "vitest";
import { activity, call, createOwn, ok, open, requestOne, reportsTestbed } from "./reports-testbed";

const bed = reportsTestbed();

interface Reviewable {
  activities: { id: string }[];
  version: number;
}

/** Approves everything, except the activities given feedback. */
const verdictsFor = (
  report: Reviewable,
  feedback: Record<number, string> = {},
  note: string | null = null,
) => ({
  verdicts: report.activities.map(({ id }, index) =>
    feedback[index]
      ? { activityId: id, result: "changes", feedback: feedback[index] }
      : { activityId: id, result: "approved" },
  ),
  note,
  version: report.version,
});

/** The manager's own report, sent to the super admin unless told otherwise. */
async function sentOwn(overrides: Record<string, unknown> = {}) {
  const id = await createOwn(bed, bed.as.manager, {
    activities: [activity("First", { status: "done" }), activity("Second")],
    ...overrides,
  });
  await ok(bed, bed.as.manager, "POST", `/${id}/send`);
  return open(bed, bed.as.manager, id);
}

describe("reviewing a report", () => {
  it("sends back what needs changes, then finishes once it is fixed", async () => {
    const sent = await sentOwn();
    const path = `/${sent.id}`;
    const returned = await ok(
      bed,
      bed.as.superAdmin,
      "POST",
      `${path}/review`,
      verdictsFor(sent, { 1: "Who did you reach?" }, "Nearly there"),
    );
    expect(returned.stage).toBe("changes");

    const back = await open(bed, bed.as.manager, sent.id);
    const [approved, toFix] = back.activities;
    expect(approved).toMatchObject({ verdict: "approved", canWork: false });
    expect(toFix).toMatchObject({
      verdict: "changes",
      feedback: "Who did you reach?",
      canWork: true,
    });
    expect(back.can).toMatchObject({ send: true, writeEndOfDay: false, addActivity: false });

    const work = { status: "done", outcome: "All of them" };
    const save = (id: string) => call(bed, bed.as.manager, "PUT", `${path}/activities/${id}`, work);
    expect((await save(approved.id)).statusCode).toBe(409);
    expect((await save(toFix.id)).statusCode).toBe(200);
    await ok(bed, bed.as.manager, "POST", `${path}/send`);

    const again = await open(bed, bed.as.superAdmin, sent.id);
    const done = await ok(bed, bed.as.superAdmin, "POST", `${path}/review`, verdictsFor(again));
    expect(done.stage).toBe("reviewed");
    expect(done.history.map((e: { kind: string }) => e.kind)).toEqual([
      "reviewed",
      "sent",
      "returned",
      "sent",
      "created",
    ]);
    expect(done.history[2]).toMatchObject({ changes: 1, note: "Nearly there" });
  });

  it("takes one verdict for every activity, and feedback with each change", async () => {
    const sent = await sentOwn();
    const review = async (body: object) =>
      (await call(bed, bed.as.superAdmin, "POST", `/${sent.id}/review`, body)).statusCode;
    const whole = verdictsFor(sent);
    const [first] = whole.verdicts;
    expect(await review({ ...whole, verdicts: [first] })).toBe(400);
    expect(await review({ ...whole, verdicts: [first, first] })).toBe(400);
    expect(
      await review({ ...whole, verdicts: [first, { ...whole.verdicts[1], result: "changes" }] }),
    ).toBe(400);
    expect(await review(whole)).toBe(200);
  });

  it("is finished by whichever reviewer is first, and the second is told", async () => {
    const sent = await sentOwn({ reviewerIds: [bed.ids.superAdmin, bed.ids.director] });
    const body = verdictsFor(sent);
    const answers = await Promise.all(
      [bed.as.superAdmin, bed.as.director].map((cookie) =>
        call(bed, cookie, "POST", `/${sent.id}/review`, body),
      ),
    );
    expect(answers.map((res) => res.statusCode).sort()).toEqual([200, 409]);
  });

  it("is never the author's, nor anyone's before it is sent", async () => {
    const id = await requestOne(bed);
    const draft = await open(bed, bed.as.director, id);
    const early = await call(bed, bed.as.director, "POST", `/${id}/review`, verdictsFor(draft));
    expect(early.statusCode).toBe(409);
    const sent = await sentOwn();
    const own = await call(bed, bed.as.manager, "POST", `/${sent.id}/review`, verdictsFor(sent));
    expect(own.statusCode).toBe(403);
  });

  it("checks the right to review again when the review comes in", async () => {
    const reviewer = await bed.f.staff("super_admin", "Dina Magdy");
    const sent = await sentOwn({ reviewerIds: [reviewer.id] });
    await bed.f.grant(reviewer.id, "reports.review", false);
    const res = await call(bed, reviewer.cookie, "POST", `/${sent.id}/review`, verdictsFor(sent));
    expect(res.statusCode).toBe(403);
    await ok(bed, bed.as.director, "POST", `/${sent.id}/review`, verdictsFor(sent));
  });
});

describe("reviewers", () => {
  it("change until the review is finished, by the author or the Director", async () => {
    const sent = await sentOwn();
    const change = (cookie: string, reviewerIds: string[], version: number) =>
      call(bed, cookie, "PUT", `/${sent.id}/reviewers`, { reviewerIds, version });
    expect((await change(bed.as.superAdmin, [bed.ids.director], sent.version)).statusCode).toBe(
      403,
    );
    expect((await change(bed.as.manager, [bed.ids.admin], sent.version)).statusCode).toBe(400);
    expect((await change(bed.as.manager, [], sent.version)).statusCode).toBe(400);
    const moved = await change(bed.as.manager, [bed.ids.director], sent.version);
    expect(moved.json().reviewers).toMatchObject([{ id: bed.ids.director }]);
    expect((await call(bed, bed.as.superAdmin, "GET", `/${sent.id}`)).statusCode).toBe(404);

    const now = await open(bed, bed.as.director, sent.id);
    await ok(bed, bed.as.director, "POST", `/${sent.id}/review`, verdictsFor(now));
    const late = await change(bed.as.manager, [bed.ids.superAdmin], now.version + 1);
    expect(late.statusCode).toBe(409);
  });
});

describe("reopening", () => {
  it("is the Director's, and puts the report back with its reviewers", async () => {
    const sent = await sentOwn();
    const path = `/${sent.id}`;
    await ok(bed, bed.as.superAdmin, "POST", `${path}/review`, verdictsFor(sent));
    for (const cookie of [bed.as.superAdmin, bed.as.manager]) {
      expect((await call(bed, cookie, "POST", `${path}/reopen`)).statusCode).toBe(403);
    }
    const reopened = await ok(bed, bed.as.director, "POST", `${path}/reopen`);
    expect(reopened.stage).toBe("review");
    expect(reopened.activities[0].verdict).toBeNull();
    expect(reopened.history.map((e: { kind: string }) => e.kind)).toEqual([
      "reopened",
      "reviewed",
      "sent",
      "created",
    ]);
    expect((await call(bed, bed.as.director, "POST", `${path}/reopen`)).statusCode).toBe(409);
    const again = await open(bed, bed.as.superAdmin, sent.id);
    await ok(bed, bed.as.superAdmin, "POST", `${path}/review`, verdictsFor(again));
  });
});
