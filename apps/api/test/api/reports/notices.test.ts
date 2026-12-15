import { describe, expect, it } from "vitest";
import { DueReminderService } from "../../../src/modules/reports/notify/due-reminder.service";
import { changeStatus } from "../support/platform-access";
import {
  call,
  createOwn,
  inDays,
  ok,
  open,
  requestBody,
  requestOne,
  reportsTestbed,
} from "./reports-testbed";

const bed = reportsTestbed();

interface Notice {
  type: string;
  params: Record<string, string>;
  target: { type: string; id: string };
  gone: boolean;
}

const noticesOn = async (cookie: string, reportId: string): Promise<Notice[]> =>
  (await bed.f.call(cookie, "GET", "/api/notifications"))
    .json()
    .items.filter((notice: Notice) => notice.target.id === reportId);
const typesOn = async (cookie: string, reportId: string) =>
  (await noticesOn(cookie, reportId)).map((notice) => notice.type);
const badge = async (cookie: string) =>
  (await bed.f.call(cookie, "GET", "/api/shell/counts")).json().activityReports;

const approveAll = async (cookie: string, id: string) => {
  const report = await open(bed, cookie, id);
  return ok(bed, cookie, "POST", `/${id}/review`, {
    verdicts: report.activities.map((a: { id: string }) => ({
      activityId: a.id,
      result: "approved",
    })),
    note: null,
    version: report.version,
  });
};

describe("report notices", () => {
  it("tell the person asked, the reviewers once it is sent, and the author how it went", async () => {
    const id = await requestOne(bed, { title: "Week 50" });
    const [asked] = await noticesOn(bed.as.admin, id);
    expect(asked).toMatchObject({
      type: "reports.requested",
      params: { title: "Week 50", actor: expect.any(String) },
      target: { type: "report", id },
    });
    await ok(bed, bed.as.admin, "POST", `/${id}/send`);
    expect(await typesOn(bed.as.director, id)).toEqual(["reports.sent"]);
    await approveAll(bed.as.director, id);
    expect(await typesOn(bed.as.admin, id)).toEqual(["reports.reviewed", "reports.requested"]);
  });

  it("say when the plan changed, and when the report was withdrawn", async () => {
    const id = await requestOne(bed);
    const { version } = await open(bed, bed.as.director, id);
    const { dueDate, activities } = requestBody(bed);
    const plan = { title: "New plan", dueDate, activities, version };
    await ok(bed, bed.as.director, "PUT", `/${id}/plan`, plan);
    expect((await call(bed, bed.as.director, "DELETE", `/${id}`)).statusCode).toBe(204);
    const notices = await noticesOn(bed.as.admin, id);
    expect(notices.map((notice) => notice.type)).toEqual([
      "reports.withdrawn",
      "reports.plan_changed",
      "reports.requested",
    ]);
    expect(notices.every((notice) => notice.gone)).toBe(true);
  });

  it("reach a reviewer who joins while the report waits", async () => {
    const id = await createOwn(bed, bed.as.manager);
    await ok(bed, bed.as.manager, "POST", `/${id}/send`);
    const { version } = await open(bed, bed.as.manager, id);
    await ok(bed, bed.as.manager, "PUT", `/${id}/reviewers`, {
      reviewerIds: [bed.ids.superAdmin, bed.ids.director],
      version,
    });
    expect(await typesOn(bed.as.director, id)).toEqual(["reports.sent"]);
    expect(await typesOn(bed.as.superAdmin, id)).toEqual(["reports.sent"]);
  });

  it("remind the author once the due afternoon comes, only if it is unsent and still due", async () => {
    const reminders = bed.testApp.app.get(DueReminderService);
    const dueDate = inDays(2);
    const job = (reportId: string, day = dueDate) => ({
      agencyId: bed.f.acmeId,
      reportId,
      dueDate: day,
    });
    const waiting = await requestOne(bed, { dueDate });
    await reminders.remind(job(waiting, inDays(5)));
    expect(await typesOn(bed.as.admin, waiting)).toEqual(["reports.requested"]);
    await changeStatus(bed.testApp, "suspend", "acme");
    await reminders.remind(job(waiting));
    await changeStatus(bed.testApp, "reactivate", "acme");
    expect(await typesOn(bed.as.admin, waiting)).toEqual(["reports.requested"]);
    await reminders.remind(job(waiting));
    expect(await typesOn(bed.as.admin, waiting)).toEqual([
      "reports.due_today",
      "reports.requested",
    ]);
    const sent = await requestOne(bed, { dueDate });
    await ok(bed, bed.as.admin, "POST", `/${sent}/send`);
    await reminders.remind(job(sent));
    expect(await typesOn(bed.as.admin, sent)).toEqual(["reports.requested"]);
  });
});

describe("the menu count", () => {
  it("adds up a person's unfinished reports and those waiting for their review", async () => {
    const author = await bed.f.staff("admin", "Salma Hany");
    const reviewer = await bed.f.staff("super_admin", "Nader Zaki");
    expect(await badge(author.cookie)).toBe(0);
    const id = await requestOne(bed, { personIds: [author.id] });
    expect(await badge(author.cookie)).toBe(1);
    await createOwn(bed, reviewer.cookie, { reviewerIds: [bed.ids.director] });
    expect(await badge(reviewer.cookie)).toBe(1);

    const { version } = await open(bed, bed.as.director, id);
    await ok(bed, bed.as.director, "PUT", `/${id}/reviewers`, {
      reviewerIds: [reviewer.id],
      version,
    });
    await ok(bed, author.cookie, "POST", `/${id}/send`);
    expect(await badge(author.cookie)).toBe(0);
    expect(await badge(reviewer.cookie)).toBe(2);
    await approveAll(reviewer.cookie, id);
    expect(await badge(reviewer.cookie)).toBe(1);
    expect(await badge(bed.as.client)).toBeUndefined();
  });
});

describe("Tracking", () => {
  it("records what happened to a report, and nothing about an own draft", async () => {
    const id = await requestOne(bed, { title: "Tracked report" });
    await ok(bed, bed.as.admin, "POST", `/${id}/send`);
    await approveAll(bed.as.director, id);
    await ok(bed, bed.as.director, "POST", `/${id}/reopen`);
    const draft = await createOwn(bed, bed.as.manager, { title: "Private draft" });
    await call(bed, bed.as.manager, "DELETE", `/${draft}`);

    const events = (
      await bed.f.call(bed.as.director, "GET", "/api/audit-events?area=reports")
    ).json();
    const about = (label: string) =>
      events.items
        .filter((event: { target: { label: string } }) => event.target.label === label)
        .map((event: { action: string }) => event.action);
    expect(about("Tracked report")).toEqual([
      "report.reopened",
      "report.reviewed",
      "report.sent",
      "report.requested",
    ]);
    expect(about("Private draft")).toEqual([]);
  });
});
