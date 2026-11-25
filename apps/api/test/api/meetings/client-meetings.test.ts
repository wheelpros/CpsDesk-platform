import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { signInAs } from "../support/people";
import { projectFixtures, type ProjectFixtures } from "../support/project-fixtures";
import { startTestApp, type TestApp } from "../support/test-app";

let testApp: TestApp;
let f: ProjectFixtures;
let manager: string;
let superAdmin: string;
let client: string;

beforeAll(async () => {
  testApp = await startTestApp();
  f = await projectFixtures(testApp);
  manager = await signInAs(testApp.app, "account_manager");
  superAdmin = await signInAs(testApp.app, "super_admin");
  client = await signInAs(testApp.app, "client");
}, 120_000);

afterAll(async () => {
  await f?.close();
  await testApp?.close();
});

const day = (offset: number) =>
  new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10);
const nextWeek = `from=${day(7)}&to=${day(13)}&duration=30&zone=Europe/London`;

const openSlots = async (): Promise<string[]> =>
  (await f.call(client, "GET", `/api/my-meetings/open-times?${nextWeek}`))
    .json()
    .slots.map((s: { startsAt: string }) => s.startsAt);

interface Meeting {
  id: string;
  topic: string;
  status: string;
  version: number;
  viewerState: string;
  actions: string[];
}

const upcoming = async (cookie: string, path = "/api/my-meetings/upcoming"): Promise<Meeting[]> =>
  (await f.call(cookie, "GET", path)).json().items;

const weekly = {
  mon: [["10:00", "12:00"]],
  tue: [],
  wed: [],
  thu: [],
  fri: [],
  sat: [],
  sun: [],
};

describe("a staff member's hours", () => {
  it("start from the agency's working week until they are saved", async () => {
    const res = await f.call(superAdmin, "GET", "/api/meetings/availability");
    expect(res.json()).toMatchObject({ saved: false, timeZone: "Europe/London", slotMinutes: 30 });
    expect(res.json().weekly.mon).toEqual([["09:00", "17:00"]]);
  });

  it("save with their days off, and refuse overlapping ranges", async () => {
    const body = {
      timeZone: "Europe/London",
      slotMinutes: 60,
      bufferMinutes: 10,
      noticeHours: 12,
      horizonDays: 60,
      weekly,
      timeOff: [{ dateFrom: "2027-01-01", dateTo: "2027-01-03", label: "New year" }],
    };
    const saved = await f.call(superAdmin, "PUT", "/api/meetings/availability", body);
    expect(saved.json()).toMatchObject({
      saved: true,
      slotMinutes: 60,
      timeOff: [{ label: "New year" }],
    });
    const overlapping = {
      ...body,
      weekly: {
        ...weekly,
        tue: [
          ["09:00", "11:00"],
          ["10:00", "12:00"],
        ],
      },
    };
    expect(
      (await f.call(superAdmin, "PUT", "/api/meetings/availability", overlapping)).statusCode,
    ).toBe(400);
  });

  it("give open times in the zone asked for", async () => {
    const res = await f.call(manager, "GET", `/api/meetings/open-times?${nextWeek}`);
    expect(res.json().timeZone).toBe("Europe/London");
    expect(res.json().slots.length).toBeGreaterThan(0);
  });
});

describe("a client's meetings", () => {
  it("lists their account's meetings, with what waits on them", async () => {
    const states = Object.fromEntries(
      (await upcoming(client)).map((m) => [m.topic, m.viewerState]),
    );
    expect(states).toMatchObject({
      "Q1 campaign kickoff": "confirmed",
      "Website copy review": "waiting_on_them",
      "Ad budget sign-off": "needs_answer",
    });
    expect(Object.keys(states)).not.toContain("New season offers");
  });

  it("asks for one of the team's open times and tells the team", async () => {
    const slots = await openSlots();
    expect(slots.length).toBeGreaterThan(0);
    const res = await f.call(client, "POST", "/api/my-meetings", {
      topic: "Menu photos",
      notes: "",
      startsAt: slots[0],
      durationMinutes: 30,
      timeZone: "Europe/London",
    });
    expect(res.statusCode).toBe(201);
    await testApp.mailSettled();
    expect(testApp.mail.lastTo("account-manager@acme.test")?.subject).toBe(
      "Meeting request: Menu photos",
    );
    const staffView = (await upcoming(manager, "/api/meetings/upcoming")).find(
      (m) => m.id === res.json().id,
    );
    expect(staffView?.viewerState).toBe("needs_answer");
  });

  it("makes staff say so before confirming a request over another of their meetings", async () => {
    const startsAt = (await openSlots()).at(-1)!;
    const ask = async (topic: string): Promise<string> =>
      (
        await f.call(client, "POST", "/api/my-meetings", {
          topic,
          notes: "",
          startsAt,
          durationMinutes: 30,
          timeZone: "Europe/London",
        })
      ).json().id;
    const ids = [await ask("Same time A"), await ask("Same time B")];
    const confirm = (id: string, force = false) =>
      f.call(manager, "POST", `/api/meetings/${id}/answer`, {
        answer: "confirm",
        message: "",
        version: 1,
        force,
      });
    const answers = await Promise.all(ids.map((id) => confirm(id)));
    expect(answers.map((res) => res.statusCode).sort()).toEqual([200, 409]);
    const refused = answers.findIndex((res) => res.statusCode === 409);
    expect(answers[refused]!.json().error.code).toBe("meeting_clash");
    const forced = await confirm(ids[refused]!, true);
    expect(forced.json()).toMatchObject({ status: "confirmed" });
  });

  it("refuses a time outside the team's open times", async () => {
    const res = await f.call(client, "POST", "/api/my-meetings", {
      topic: "Night call",
      notes: "",
      startsAt: `${day(8)}T02:00:00Z`,
      durationMinutes: 30,
      timeZone: "Europe/London",
    });
    expect(res.statusCode).toBe(409);
    expect(res.json().error.code).toBe("slot_taken");
  });

  it("lets the client change and then withdraw their own request", async () => {
    const [first, second] = await openSlots();
    const id = (
      await f.call(client, "POST", "/api/my-meetings", {
        topic: "Logo brief",
        notes: "",
        startsAt: first,
        durationMinutes: 30,
        timeZone: "Europe/London",
      })
    ).json().id;
    const edited = await f.call(client, "PUT", `/api/my-meetings/${id}`, {
      topic: "Logo brief v2",
      notes: "Bring sketches",
      startsAt: second,
      durationMinutes: 30,
      timeZone: "Europe/London",
      version: 1,
    });
    expect(edited.json()).toMatchObject({ topic: "Logo brief v2", actions: ["edit", "withdraw"] });
    const withdrawn = await f.call(client, "POST", `/api/my-meetings/${id}/withdraw`, {
      reason: "",
      version: 2,
    });
    expect(withdrawn.json()).toMatchObject({ status: "cancelled", actions: [] });
    await testApp.mailSettled();
    expect(testApp.mail.lastTo("account-manager@acme.test")?.subject).toBe(
      "Meeting request withdrawn: Logo brief v2",
    );
  });

  it("lets the owner confirm what the team sent, and tells its sender", async () => {
    const proposal = (await upcoming(client)).find((m) => m.topic === "Ad budget sign-off")!;
    expect(proposal.actions).toEqual(["confirm", "decline"]);
    const res = await f.call(client, "POST", `/api/my-meetings/${proposal.id}/answer`, {
      answer: "confirm",
      message: "",
      version: proposal.version,
    });
    expect(res.json()).toMatchObject({ status: "confirmed", actions: ["cancel"] });
    await testApp.mailSettled();
    const mail = testApp.mail.lastTo("account-manager@acme.test");
    expect(mail?.subject).toBe("Meeting confirmed: Ad budget sign-off");
    expect(mail?.attachments?.[0]?.content).toContain("METHOD:REQUEST");
  });

  it("keeps each side to its own routes", async () => {
    expect((await f.call(manager, "GET", "/api/my-meetings/upcoming")).statusCode).toBe(403);
    expect((await f.call(client, "GET", "/api/meetings/upcoming")).statusCode).toBe(403);
    expect((await f.call(client, "GET", "/api/meetings/availability")).statusCode).toBe(403);
  });

  it("gives the same 404 for another client's meeting", async () => {
    const director = (
      await upcoming(await signInAs(testApp.app, "director"), "/api/meetings/upcoming")
    ).find((m) => m.topic === "New season offers")!;
    expect((await f.call(client, "GET", `/api/my-meetings/${director.id}`)).statusCode).toBe(404);
  });
});
