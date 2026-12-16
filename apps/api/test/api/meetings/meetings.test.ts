import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { signInAs } from "../support/people";
import { projectFixtures, type ProjectFixtures } from "../support/project-fixtures";
import { signIn, startTestApp, type TestApp } from "../support/test-app";

let testApp: TestApp;
let f: ProjectFixtures;
let manager: string;
let director: string;
let admin: string;

beforeAll(async () => {
  testApp = await startTestApp();
  f = await projectFixtures(testApp);
  manager = await signInAs(testApp.app, "account_manager");
  director = await signIn(testApp.app, "acme");
  admin = await signInAs(testApp.app, "admin");
}, 120_000);

afterAll(async () => {
  await f?.close();
  await testApp?.close();
});

interface Meeting {
  id: string;
  topic: string;
  status: string;
  version: number;
  viewerState: string;
  actions: string[];
  attendee: { kind: string; id?: string; name: string };
  host: { id: string; name: string } | null;
}

const upcoming = async (cookie: string): Promise<Meeting[]> =>
  (await f.call(cookie, "GET", "/api/meetings/upcoming")).json().items;

let day = 0;
/** A fresh weekday morning in March 2027 for each booking, so tests don't clash. */
const nextSlot = () => `2027-03-${String(1 + (day++ % 27)).padStart(2, "0")}T10:00:00+00:00`;

const booking = (over: object = {}) => ({
  mode: "direct",
  attendee: { kind: "client", clientAccountId: f.northwind },
  topic: "Launch plan",
  notes: "",
  startsAt: nextSlot(),
  durationMinutes: 30,
  timeZone: "Europe/London",
  ...over,
});

describe("the staff meetings list", () => {
  it("shows the Account Manager their client's meetings, each in their own words", async () => {
    const items = await upcoming(manager);
    const states = Object.fromEntries(items.map((m) => [m.topic, m.viewerState]));
    expect(states).toMatchObject({
      "Q1 campaign kickoff": "confirmed",
      "Website copy review": "needs_answer",
      "Ad budget sign-off": "waiting_on_them",
    });
    expect(items.some((m) => m.topic === "New season offers")).toBe(false);
  });

  it("shows the Director requests nobody is assigned to, not other teams' meetings", async () => {
    const topics = (await upcoming(director)).map((m) => m.topic);
    expect(topics).toContain("New season offers");
    expect(topics).not.toContain("Website copy review");
  });

  it("keeps staff without calendar.use off the page", async () => {
    const res = await f.call(admin, "GET", "/api/meetings/upcoming");
    expect(res.statusCode).toBe(403);
  });

  it("checks the calendar range", async () => {
    const res = await f.call(manager, "GET", "/api/meetings?from=2027-01-01&to=2027-06-01");
    expect(res.statusCode).toBe(400);
  });
});

describe("booking a meeting", () => {
  it("books a client's owner straight in and emails them an invite", async () => {
    const body = booking();
    const res = await f.call(manager, "POST", "/api/meetings", body);
    expect(res.statusCode).toBe(201);
    const meeting: Meeting = (
      await f.call(manager, "GET", `/api/meetings/${res.json().id}`)
    ).json();
    expect(meeting).toMatchObject({ status: "confirmed", viewerState: "confirmed" });
    await testApp.mailSettled();
    const mail = testApp.mail.lastTo("client@acme.test");
    expect(mail?.subject).toBe("Meeting booked: Launch plan");
    expect(mail?.attachments?.[0]?.content).toContain("METHOD:REQUEST");
  });

  it("refuses a time the host is already booked for, unless told to book anyway", async () => {
    const startsAt = nextSlot();
    await f.call(manager, "POST", "/api/meetings", booking({ startsAt }));
    const clash = await f.call(
      manager,
      "POST",
      "/api/meetings",
      booking({ startsAt, topic: "Second" }),
    );
    expect(clash.statusCode).toBe(409);
    expect(clash.json().error).toMatchObject({ code: "meeting_clash" });
    const forced = await f.call(
      manager,
      "POST",
      "/api/meetings",
      booking({ startsAt, force: true }),
    );
    expect(forced.statusCode).toBe(201);
  });

  it("lets only one of two bookings sent at once take the same time", async () => {
    const startsAt = nextSlot();
    const sent = await Promise.all(
      ["First", "Second", "Third"].map((topic) =>
        f.call(manager, "POST", "/api/meetings", booking({ startsAt, topic })),
      ),
    );
    expect(sent.map((res) => res.statusCode).sort()).toEqual([201, 409, 409]);
  });

  it("lets only one of two meetings moved at once take the same time", async () => {
    const made = [booking({ topic: "Move A" }), booking({ topic: "Move B" })];
    const ids: string[] = [];
    for (const body of made) {
      ids.push((await f.call(manager, "POST", "/api/meetings", body)).json().id);
    }
    const target = { topic: "Moved", notes: "", startsAt: nextSlot(), durationMinutes: 30 };
    const moved = await Promise.all(
      ids.map((id) =>
        f.call(manager, "PUT", `/api/meetings/${id}`, {
          ...target,
          timeZone: "Europe/London",
          version: 1,
        }),
      ),
    );
    expect(moved.map((res) => res.statusCode).sort()).toEqual([200, 409]);
  });

  it("refuses a time that has passed", async () => {
    const res = await f.call(
      manager,
      "POST",
      "/api/meetings",
      booking({ startsAt: "2020-01-01T10:00:00Z" }),
    );
    expect(res.statusCode).toBe(409);
  });

  it("sends a guest a booking, never a proposal", async () => {
    const guest = { kind: "guest", name: "Sam Guest", email: "sam@example.com" };
    const proposal = await f.call(
      manager,
      "POST",
      "/api/meetings",
      booking({ mode: "proposal", attendee: guest }),
    );
    expect(proposal.statusCode).toBe(400);
    const direct = await f.call(manager, "POST", "/api/meetings", booking({ attendee: guest }));
    expect(direct.statusCode).toBe(201);
    await testApp.mailSettled();
    expect(testApp.mail.lastTo("sam@example.com")?.text).not.toContain("http");
  });

  it("keeps a booker to the clients they see", async () => {
    const res = await f.call(
      manager,
      "POST",
      "/api/meetings",
      booking({ attendee: { kind: "client", clientAccountId: f.blueDune } }),
    );
    expect(res.statusCode).toBe(404);
  });
});

describe("answering and cancelling", () => {
  it("keeps a proposal pending and silent until the other side answers the current version", async () => {
    const client = await signInAs(testApp.app, "client");
    const created = await f.call(manager, "POST", "/api/meetings", booking({ mode: "proposal" }));
    expect(created.statusCode).toBe(201);
    const id = created.json().id;
    const url = `/api/my-meetings/${id}`;
    const original = (await f.call(client, "GET", url)).json();
    expect(original).toMatchObject({ status: "pending", version: 1 });
    await testApp.mailSettled();
    const before = testApp.mail.sent.length;
    const decline = { answer: "decline", message: "Please reschedule", version: 1 };

    const own = await f.call(manager, "POST", `/api/meetings/${id}/answer`, decline);
    expect(own.statusCode).toBe(403);
    const cancel = await f.call(client, "POST", `${url}/cancel`, { reason: "", version: 1 });
    expect(cancel.statusCode).toBe(403);
    const stale = await f.call(client, "POST", `${url}/answer`, { ...decline, version: 2 });
    expect(stale.statusCode).toBe(409);
    await testApp.mailSettled();
    expect(testApp.mail.sent).toHaveLength(before);
    expect((await f.call(client, "GET", url)).json()).toMatchObject({
      status: "pending",
      version: 1,
      host: original.host,
    });

    const answered = await f.call(client, "POST", `${url}/answer`, decline);
    expect(answered.statusCode).toBe(200);
    expect(answered.json()).toMatchObject({
      status: "declined",
      attendeeMessage: decline.message,
      version: 2,
      host: original.host,
      actions: [],
    });
    await testApp.mailSettled();
    expect(testApp.mail.lastTo("account-manager@acme.test")?.text).toContain(decline.message);
  });

  it("lets an owner cancel a confirmed booking but prevents withdrawal", async () => {
    const client = await signInAs(testApp.app, "client");
    const created = await f.call(manager, "POST", "/api/meetings", booking());
    expect(created.statusCode).toBe(201);
    const url = `/api/my-meetings/${created.json().id}`;
    const body = { reason: "Plans changed", version: 1 };
    expect((await f.call(client, "POST", `${url}/withdraw`, body)).statusCode).toBe(403);
    const cancelled = await f.call(client, "POST", `${url}/cancel`, body);
    expect(cancelled.statusCode).toBe(200);
    expect(cancelled.json()).toMatchObject({
      status: "cancelled",
      version: 2,
      cancelReason: body.reason,
    });
    await testApp.mailSettled();
    const mail = testApp.mail.lastTo("account-manager@acme.test");
    expect(mail?.attachments?.[0]?.content).toContain("METHOD:CANCEL");
  });

  it("confirms a client's request, makes the answerer its host and tells the client", async () => {
    const request = (await upcoming(manager)).find((m) => m.topic === "Website copy review")!;
    const res = await f.call(manager, "POST", `/api/meetings/${request.id}/answer`, {
      answer: "confirm",
      message: "See you then",
      version: request.version,
    });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toMatchObject({ status: "confirmed", host: { name: expect.any(String) } });
    const stale = await f.call(manager, "POST", `/api/meetings/${request.id}/answer`, {
      answer: "decline",
      message: "",
      version: request.version,
    });
    expect(stale.statusCode).toBe(403);
    await testApp.mailSettled();
    expect(testApp.mail.lastTo("client@acme.test")?.text).toContain("See you then");
  });

  it("won't let the sender answer their own proposal", async () => {
    const proposal = (await upcoming(manager)).find((m) => m.topic === "Ad budget sign-off")!;
    const res = await f.call(manager, "POST", `/api/meetings/${proposal.id}/answer`, {
      answer: "confirm",
      message: "",
      version: proposal.version,
    });
    expect(res.statusCode).toBe(403);
  });

  it("turns away an edit made against an older version", async () => {
    const id = (
      await f.call(manager, "POST", "/api/meetings", booking({ topic: "Movable" }))
    ).json().id;
    const edit = (version: number) =>
      f.call(manager, "PUT", `/api/meetings/${id}`, { ...booking({ topic: "Moved" }), version });
    expect((await edit(1)).statusCode).toBe(200);
    expect((await edit(1)).statusCode).toBe(409);
  });

  it("cancels a confirmed meeting and sends the calendar a cancellation", async () => {
    const id = (
      await f.call(manager, "POST", "/api/meetings", booking({ topic: "Called off" }))
    ).json().id;
    const res = await f.call(manager, "POST", `/api/meetings/${id}/cancel`, {
      reason: "Ill",
      version: 1,
    });
    expect(res.json()).toMatchObject({
      status: "cancelled",
      viewerState: "cancelled",
      actions: [],
    });
    await testApp.mailSettled();
    const mail = testApp.mail.lastTo("client@acme.test");
    expect(mail?.subject).toBe("Meeting cancelled: Called off");
    expect(mail?.attachments?.[0]?.content).toContain("METHOD:CANCEL");
  });

  it("gives the same 404 for a malformed id or one the viewer can't see", async () => {
    const hidden = (await upcoming(director)).find((m) => m.topic === "New season offers")!;
    for (const id of ["nope", hidden.id]) {
      const res = await f.call(manager, "GET", `/api/meetings/${id}`);
      expect(res.statusCode).toBe(404);
    }
  });
});

describe("a client profile's appointments", () => {
  const range = () => {
    const day = (offset: number) =>
      new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10);
    return `from=${day(0)}&to=${day(20)}`;
  };

  it("lists the client's meetings to their team, read-only without calendar.use", async () => {
    const adminId = (await f.call(admin, "GET", "/api/auth/me")).json().id;
    await f.grant(adminId, "clients.details");
    const res = await f.call(admin, "GET", `/api/clients/${f.northwind}/meetings?${range()}`);
    expect(res.statusCode).toBe(200);
    const items: Meeting[] = res.json().items;
    expect(items.map((m) => m.topic)).toContain("Q1 campaign kickoff");
    expect(items.every((m) => m.actions.length === 0)).toBe(true);
  });

  it("hides a client the viewer can't open", async () => {
    const res = await f.call(admin, "GET", `/api/clients/${f.blueDune}/meetings?${range()}`);
    expect(res.statusCode).toBe(404);
  });
});
