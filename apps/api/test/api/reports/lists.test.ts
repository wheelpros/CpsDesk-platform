import { describe, expect, it } from "vitest";
import { activityReports, eq, withTenant } from "@cpsdesk/db";
import {
  call,
  createOwn,
  idsIn,
  inDays,
  NO_ANSWERS,
  ok,
  open,
  requestOne,
  reportsTestbed,
} from "./reports-testbed";

const bed = reportsTestbed();

/** Moves a due day into the past, which no form can do. */
const makeLate = (id: string) =>
  withTenant(bed.f.owner.db, bed.f.acmeId, (tx) =>
    tx
      .update(activityReports)
      .set({ dueDate: inDays(-3) })
      .where(eq(activityReports.id, id)),
  );

const team = (cookie: string, query = "") => ok(bed, cookie, "GET", `/team${query}`);

describe("My reports", () => {
  it("puts what needs the person before what they sent", async () => {
    const { cookie } = await bed.f.staff("account_manager", "Karim Adly");
    const sent = await createOwn(bed, cookie);
    await ok(bed, cookie, "POST", `/${sent}/send`);
    const draft = await createOwn(bed, cookie);
    const page = await ok(bed, cookie, "GET", "/mine");
    expect(idsIn(page)).toEqual([draft, sent]);
    expect(page).toMatchObject({ total: 2, needsYou: 1 });
    expect(page.items[0].can).toEqual({ edit: true, withdraw: true });
    expect(page.items[1].can).toEqual({ edit: false, withdraw: false });
  });
});

describe("the Team list", () => {
  it("shows the Director everyone, and others what they asked for or review", async () => {
    const toManager = await createOwn(bed, bed.as.superAdmin, { reviewerIds: [bed.ids.manager] });
    await ok(bed, bed.as.superAdmin, "POST", `/${toManager}/send`);
    const requested = await requestOne(bed);
    const director = idsIn(await team(bed.as.director));
    expect(director).toEqual(expect.arrayContaining([toManager, requested]));
    const manager = idsIn(await team(bed.as.manager));
    expect(manager).toContain(toManager);
    expect(manager).not.toContain(requested);
    expect(idsIn(await team(bed.as.superAdmin))).not.toContain(toManager);
    expect((await call(bed, bed.as.admin, "GET", "/team")).statusCode).toBe(403);
  });

  it("opens everyone's reports to reports.view_all, without the right to review", async () => {
    const reader = await bed.f.staff("admin", "Reem Nabil");
    await bed.f.grant(reader.id, "reports.view_all");
    const id = await requestOne(bed);
    await ok(bed, bed.as.admin, "POST", `/${id}/send`);
    expect(idsIn(await team(reader.cookie))).toContain(id);
    expect((await open(bed, reader.cookie, id)).can).toMatchObject({ review: false, edit: false });
  });

  it("counts its tiles before filters, and filters by each", async () => {
    const author = await bed.f.staff("account_manager", "Hana Saleh");
    const ask = (title: string) => requestOne(bed, { personIds: [author.id], title });
    const late = await ask("Late 100%");
    await makeLate(late);
    const waiting = await ask("Waiting");
    await ok(bed, author.cookie, "PUT", `/${waiting}/end-of-day`, {
      ...NO_ANSWERS,
      challenges: "Help",
      challengePriority: "high",
    });
    await ok(bed, author.cookie, "POST", `/${waiting}/send`);
    const planned = await ask("Planned");

    const of = async (query: string) =>
      idsIn(await team(bed.as.director, `?person=${author.id}${query}`));
    const everything = await team(bed.as.director, `?person=${author.id}`);
    expect(everything.items[0]).toMatchObject({ id: waiting, needsHelp: true });
    expect(everything.total).toBe(3);
    expect(await of("&status=overdue")).toEqual([late]);
    expect(await of("&status=review")).toEqual([waiting]);
    expect((await of("&status=unsent")).sort()).toEqual([late, planned].sort());
    expect(await of("&search=100%25")).toEqual([late]);
    expect(await of("&search=%25%25")).toEqual([]);
    expect(await of(`&to=${inDays(-2)}`)).toEqual([late]);
    expect((await of(`&from=${inDays(1)}`)).sort()).toEqual([planned, waiting].sort());
    expect(idsIn(await team(bed.as.director, "?search=hana"))).toHaveLength(3);

    const filtered = await team(bed.as.director, "?status=overdue&search=nothing-like-this");
    expect(filtered.total).toBe(0);
    expect(filtered.counts.overdue).toBeGreaterThanOrEqual(1);
    expect(filtered.counts.review).toBeGreaterThanOrEqual(1);
  });
});

describe("who gets in", () => {
  it("offers each person only the pickers they can use", async () => {
    const director = await ok(bed, bed.as.director, "GET", "/options");
    expect(director.can).toEqual({
      createOwn: true,
      request: true,
      seeTeam: true,
      manageTemplates: true,
    });
    expect(director.people.map((p: { id: string }) => p.id)).not.toContain(bed.ids.director);
    const manager = await ok(bed, bed.as.manager, "GET", "/options");
    expect(manager.can).toMatchObject({ createOwn: true, request: false, seeTeam: true });
    const reviewers = manager.reviewers.map((p: { id: string }) => p.id);
    expect(reviewers).toEqual(expect.arrayContaining([bed.ids.director, bed.ids.superAdmin]));
    expect(reviewers).not.toContain(bed.ids.admin);
    expect(await ok(bed, bed.as.admin, "GET", "/options")).toMatchObject({
      can: { createOwn: false, request: false, seeTeam: false, manageTemplates: false },
      people: [],
      reviewers: [],
    });
  });

  it("offers reviewers to someone who requests reports but writes none", async () => {
    const person = await bed.f.staff("admin", "Hala Nabil");
    await bed.f.grant(person.id, "reports.create", true);
    const options = await ok(bed, person.cookie, "GET", "/options");
    expect(options.can).toMatchObject({ createOwn: false, request: true });
    const reviewers = options.reviewers.map((p: { id: string }) => p.id);
    expect(reviewers).toContain(bed.ids.director);
    expect(reviewers).not.toContain(person.id);
  });

  it("keeps clients out", async () => {
    for (const path of ["/mine", "/team", "/options"]) {
      expect((await call(bed, bed.as.client, "GET", path)).statusCode).toBe(403);
    }
  });

  it("lets someone with the page switched off in only while a report waits for them", async () => {
    const person = await bed.f.staff("admin", "Tarek Samir");
    await bed.f.grant(person.id, "pages.daily_reports", false);
    expect((await call(bed, person.cookie, "GET", "/mine")).statusCode).toBe(403);
    const id = await requestOne(bed, { personIds: [person.id] });
    expect(idsIn(await ok(bed, person.cookie, "GET", "/mine"))).toEqual([id]);
    expect((await ok(bed, person.cookie, "POST", `/${id}/send`)).stage).toBe("review");
    expect((await call(bed, person.cookie, "GET", "/mine")).statusCode).toBe(403);
  });
});
