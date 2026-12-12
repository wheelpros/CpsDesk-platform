import { describe, expect, it } from "vitest";
import type { MyWork, TeamWork } from "@cpsdesk/contracts";
import { createOwn, makeLate, ok, reportsTestbed, requestOne } from "../reports/reports-testbed";

const bed = reportsTestbed();

const work = async <T extends MyWork | TeamWork>(cookie: string, path: string): Promise<T> =>
  (await bed.f.call(cookie, "GET", `/api/dashboard/${path}`)).json();

const reportIn = ({ items }: MyWork | TeamWork, id: string) =>
  items.find((item) => item.type === "report" && item.reportId === id);

const mine = async (cookie: string, id: string) =>
  reportIn(await work<MyWork>(cookie, "my-work"), id);
const team = async (id: string, query = "") =>
  reportIn(await work<TeamWork>(bed.as.director, `team-work${query}`), id);

describe("reports on the dashboard", () => {
  it("moves a report between its author and its reviewer as it needs each", async () => {
    const id = await createOwn(bed, bed.as.manager);
    const { superAdmin, manager } = bed.as;
    expect(await mine(manager, id)).toMatchObject({ dueDate: null, overdue: false });
    expect(await mine(superAdmin, id)).toBeUndefined();

    const sent = await ok(bed, manager, "POST", `/${id}/send`);
    expect(await mine(manager, id)).toBeUndefined();
    expect(await mine(superAdmin, id)).toMatchObject({ stage: "review", myStatus: "todo" });

    const [first, second] = sent.activities;
    const verdicts = [
      { activityId: first.id, result: "changes", feedback: "Add the dates" },
      { activityId: second.id, result: "approved" },
    ];
    const { version } = await ok(bed, superAdmin, "GET", `/${id}`);
    await ok(bed, superAdmin, "POST", `/${id}/review`, { verdicts, note: null, version });
    expect(await mine(superAdmin, id)).toBeUndefined();
    expect(await mine(manager, id)).toMatchObject({ stage: "changes", myStatus: "in_progress" });
  });

  it("shows the team's only once late, and drops the due day once sent", async () => {
    const id = await requestOne(bed);
    expect(await team(id)).toBeUndefined();
    await makeLate(bed, id);
    expect(await team(id)).toMatchObject({
      overdue: true,
      status: "todo",
      people: [{ userId: bed.ids.admin }],
    });
    expect(await team(id, `?person=${bed.ids.admin}`)).toBeDefined();
    expect(await team(id, `?person=${bed.ids.manager}`)).toBeUndefined();

    await ok(bed, bed.as.admin, "POST", `/${id}/send`);
    expect(await team(id)).toMatchObject({
      stage: "review",
      dueDate: null,
      overdue: false,
      people: [{ userId: bed.ids.director }],
    });
  });

  it("keeps someone's own draft off the team's list", async () => {
    const id = await createOwn(bed, bed.as.manager);
    expect(await team(id)).toBeUndefined();
  });

  it("leaves reports out of the team's list for someone without the page", async () => {
    const person = await bed.f.staff("super_admin", "Dina Fouad");
    await bed.f.grant(person.id, "team.overview", true);
    await bed.f.grant(person.id, "reports.view_all", true);
    const id = await requestOne(bed);
    await makeLate(bed, id);
    const seen = async () => reportIn(await work<TeamWork>(person.cookie, "team-work"), id);
    expect(await seen()).toBeDefined();
    await bed.f.grant(person.id, "pages.daily_reports", false);
    expect(await seen()).toBeUndefined();
  });
});
