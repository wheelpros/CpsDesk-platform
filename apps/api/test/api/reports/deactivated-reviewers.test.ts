import { describe, expect, it } from "vitest";
import { createOwn, idsIn, ok, reportsTestbed } from "./reports-testbed";

const bed = reportsTestbed();

const setActive = async (id: string, active: boolean) => {
  const path = `/api/settings/staff/${id}/active`;
  expect((await bed.f.call(bed.as.director, "PUT", path, { active })).statusCode).toBe(200);
};
const toReview = async (cookie: string): Promise<number> =>
  (await bed.f.call(cookie, "GET", "/api/shell/counts")).json().activityReports;
const sentNotices = async (cookie: string, reportId: string) =>
  (await bed.f.call(cookie, "GET", "/api/notifications"))
    .json()
    .items.filter(
      (notice: { type: string; target: { id: string } }) =>
        notice.type === "reports.sent" && notice.target.id === reportId,
    );

describe("a report whose reviewers are all deactivated", () => {
  it("tells the Director when it is sent", async () => {
    const reviewer = await bed.f.staff("super_admin", "Rana Leaver");
    const id = await createOwn(bed, bed.as.manager, { reviewerIds: [reviewer.id] });
    await setActive(reviewer.id, false);
    await ok(bed, bed.as.manager, "POST", `/${id}/send`);
    expect(await sentNotices(bed.as.director, id)).toHaveLength(1);
  });

  it("moves to the Director's count while it waits, and back when a reviewer returns", async () => {
    const [first, second] = [
      await bed.f.staff("super_admin", "First Reviewer"),
      await bed.f.staff("super_admin", "Second Reviewer"),
    ];
    const id = await createOwn(bed, bed.as.manager, { reviewerIds: [first.id, second.id] });
    await ok(bed, bed.as.manager, "POST", `/${id}/send`);
    expect(await sentNotices(bed.as.director, id)).toHaveLength(0);
    const before = await toReview(bed.as.director);

    await setActive(first.id, false);
    expect(await toReview(bed.as.director)).toBe(before);
    await setActive(second.id, false);
    expect(await toReview(bed.as.director)).toBe(before + 1);
    const team = await ok(bed, bed.as.director, "GET", "/team?status=review");
    expect(idsIn(team)).toContain(id);

    await setActive(first.id, true);
    expect(await toReview(bed.as.director)).toBe(before);
  });
});
