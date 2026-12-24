import { describe, expect, it } from "vitest";
import type { StaffHoldings } from "@cpsdesk/contracts";
import { eq, meetings, projects, withTenant } from "@cpsdesk/db";
import { projectBody } from "../support/project-fixtures";
import { staffSuite } from "./staff-suite";

const { suite, asDirector, url, invite, person, trackedFor } = staffSuite();

const TIME = "2027-04-05T10:00:00+00:00";

const joinTeam = async (clientId: string, userId: string) => {
  const res = await asDirector("POST", `/api/clients/${clientId}/staff`, { userId });
  expect(res.statusCode, res.body).toBe(200);
};
const host = async (cookie: string, topic: string): Promise<string> => {
  const { f } = suite();
  const res = await f.call(cookie, "POST", "/api/meetings", {
    mode: "direct",
    attendee: { kind: "client", clientAccountId: f.northwind },
    topic,
    notes: "",
    startsAt: TIME,
    durationMinutes: 30,
    timeZone: "Europe/London",
  });
  expect(res.statusCode, res.body).toBeLessThan(300);
  return res.json().id;
};
const manage = async (managerId: string, title: string): Promise<string> => {
  const body = projectBody(suite().f.northwind, { managerId, title });
  const res = await asDirector("POST", "/api/projects", body);
  expect(res.statusCode, res.body).toBeLessThan(300);
  return res.json().id;
};
const holdings = async (id: string, to?: string): Promise<StaffHoldings> => {
  const res = await asDirector("GET", url(id, `/holdings${to ? `?to=${to}` : ""}`));
  expect(res.statusCode, res.body).toBe(200);
  return res.json();
};
const areaOf = (held: StaffHoldings, area: string) => held.areas.find((a) => a.area === area);
const deactivate = (id: string, handOverToId: string | null) =>
  asDirector("PUT", url(id, "/active"), { active: false, handOverToId });

/** Two Super Admins; the first is on a client's team, manages a project and hosts a meeting. */
async function leaverAndReplacement(name: string) {
  const { f } = suite();
  const leaver = await f.staff("super_admin", `${name} Leaver`);
  const replacement = await f.staff("super_admin", `${name} Replacement`);
  await joinTeam(f.northwind, leaver.id);
  await f.grant(leaver.id, "projects.be_manager");
  await f.grant(replacement.id, "projects.be_manager");
  const projectId = await manage(leaver.id, `${name} project`);
  const meetingId = await host(leaver.cookie, `${name} call`);
  return { leaver, replacement, projectId, meetingId };
}

describe("what someone holds", () => {
  it("lists their clients, projects and meetings, and what a replacement could take", async () => {
    const { f } = suite();
    const { leaver, replacement } = await leaverAndReplacement("Listed");
    const alone = await holdings(leaver.id);
    expect(areaOf(alone, "clients")).toMatchObject({
      count: 1,
      moving: 0,
      items: [{ title: "Northwind Trading", moves: false }],
    });
    expect(areaOf(alone, "projects")!.items[0]!.title).toBe("Listed project");
    expect(areaOf(alone, "meetings")!.items[0]).toMatchObject({ title: "Listed call" });
    expect(new Date(areaOf(alone, "meetings")!.items[0]!.at!)).toEqual(new Date(TIME));

    const offered = await holdings(leaver.id, replacement.id);
    for (const area of offered.areas) expect(area.moving, area.area).toBe(area.count);
    expect(areaOf(offered, "meetings")!.items[0]!.clashes).toBe(false);

    // A place on a client's team belongs to the role.
    const admin = await f.staff("admin", "Other Role");
    expect(areaOf(await holdings(leaver.id, admin.id), "clients")).toMatchObject({ moving: 0 });
  });

  it("marks a meeting that overlaps one of the replacement's", async () => {
    const { leaver, replacement } = await leaverAndReplacement("Busy");
    await joinTeam(suite().f.northwind, replacement.id);
    await host(replacement.cookie, "Busy already");
    const offered = await holdings(leaver.id, replacement.id);
    expect(areaOf(offered, "meetings")!.items[0]).toMatchObject({ moves: true, clashes: true });
  });

  it("offers active staff who have joined, never the person themselves", async () => {
    const { f } = suite();
    const leaver = await f.staff("admin", "Offer Leaver");
    const invited = await invite();
    const ids = (await holdings(leaver.id)).successors.map((successor) => successor.id);
    expect(ids).not.toContain(leaver.id);
    expect(ids).not.toContain(invited.id);
    expect((await asDirector("GET", url(leaver.id, `/holdings?to=${invited.id}`))).statusCode).toBe(
      400,
    );
  });
});

describe("deactivating with a replacement", () => {
  it("moves everything, tells the replacement, and says in Tracking who took over", async () => {
    const { f } = suite();
    const { leaver, replacement, projectId, meetingId } = await leaverAndReplacement("Moved");
    const off = await deactivate(leaver.id, replacement.id);
    expect(off.json()).toMatchObject({ status: "deactivated" });

    expect((await holdings(leaver.id)).areas).toEqual([]);
    const [project, meeting] = await withTenant(f.owner.db, f.acmeId, async (tx) => [
      (await tx.select().from(projects).where(eq(projects.id, projectId)))[0]!,
      (await tx.select().from(meetings).where(eq(meetings.id, meetingId)))[0]!,
    ]);
    expect(project).toMatchObject({ managerUserId: replacement.id });
    expect(meeting).toMatchObject({ hostUserId: replacement.id });
    expect((await f.call(replacement.cookie, "GET", "/api/clients")).json().total).toBe(1);

    const [record] = await trackedFor(leaver.id);
    expect(record).toMatchObject({
      action: "staff.deactivated",
      after: { handedOverTo: replacement.id },
    });
    const told = (await f.call(replacement.cookie, "GET", "/api/notifications")).json().items;
    expect(told.map((notice: { type: string }) => notice.type)).toContain("meetings.host_assigned");
  });

  it("leaves everything in their name without one", async () => {
    const { leaver } = await leaverAndReplacement("Kept");
    expect((await deactivate(leaver.id, null)).statusCode).toBe(200);
    expect((await holdings(leaver.id)).areas.map((area) => area.area)).toEqual([
      "clients",
      "projects",
      "meetings",
    ]);
  });

  it("refuses a replacement who can't take over, and changes nothing", async () => {
    const { f } = suite();
    const leaver = await f.staff("admin", "Refused Leaver");
    const gone = await f.staff("admin", "Gone Already");
    await deactivate(gone.id, null);
    for (const to of [gone.id, leaver.id, (await invite()).id, crypto.randomUUID()]) {
      const res = await deactivate(leaver.id, to);
      expect(res.statusCode).toBe(400);
      expect(res.json().error.code).toBe("successor_unavailable");
    }
    expect((await person("Refused Leaver", leaver.id)).status).toBe("active");
  });

  it("records a second deactivation nowhere", async () => {
    const { f } = suite();
    const leaver = await f.staff("admin", "Twice Leaver");
    await deactivate(leaver.id, null);
    expect((await deactivate(leaver.id, null)).statusCode).toBe(200);
    expect(await trackedFor(leaver.id)).toHaveLength(1);
  });
});
