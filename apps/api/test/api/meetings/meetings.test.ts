import { describe, expect, it } from "vitest";
import { meetingFixture, type Meeting } from "./meeting-fixture";

const fixture = meetingFixture();

describe("the staff meetings list", () => {
  it("shows the Account Manager their client's meetings, each in their own words", async () => {
    const { manager, upcoming } = fixture();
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
    const { director, upcoming } = fixture();
    const topics = (await upcoming(director)).map((m) => m.topic);
    expect(topics).toContain("New season offers");
    expect(topics).not.toContain("Website copy review");
  });

  it("keeps staff without calendar.use off the page", async () => {
    const { f, admin } = fixture();
    const res = await f.call(admin, "GET", "/api/meetings/upcoming");
    expect(res.statusCode).toBe(403);
  });

  it("checks the calendar range", async () => {
    const { f, manager } = fixture();
    const res = await f.call(manager, "GET", "/api/meetings?from=2027-01-01&to=2027-06-01");
    expect(res.statusCode).toBe(400);
  });
});

describe("booking a meeting", () => {
  it("books a client's owner straight in and emails them an invite", async () => {
    const { testApp, f, manager, booking } = fixture();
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
    const { f, manager, nextSlot, booking } = fixture();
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
    const { f, manager, nextSlot, booking } = fixture();
    const startsAt = nextSlot();
    const sent = await Promise.all(
      ["First", "Second", "Third"].map((topic) =>
        f.call(manager, "POST", "/api/meetings", booking({ startsAt, topic })),
      ),
    );
    expect(sent.map((res) => res.statusCode).sort()).toEqual([201, 409, 409]);
  });

  it("lets only one of two meetings moved at once take the same time", async () => {
    const { f, manager, nextSlot, booking } = fixture();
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
    const { f, manager, booking } = fixture();
    const res = await f.call(
      manager,
      "POST",
      "/api/meetings",
      booking({ startsAt: "2020-01-01T10:00:00Z" }),
    );
    expect(res.statusCode).toBe(409);
  });

  it("sends a guest a booking, never a proposal", async () => {
    const { testApp, f, manager, booking } = fixture();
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
    const { f, manager, booking } = fixture();
    const res = await f.call(
      manager,
      "POST",
      "/api/meetings",
      booking({ attendee: { kind: "client", clientAccountId: f.blueDune } }),
    );
    expect(res.statusCode).toBe(404);
  });
});

describe("a client profile's appointments", () => {
  const range = () => {
    const day = (offset: number) =>
      new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10);
    return `from=${day(0)}&to=${day(20)}`;
  };

  it("lists the client's meetings to their team, read-only without calendar.use", async () => {
    const { f, admin } = fixture();
    const adminId = (await f.call(admin, "GET", "/api/auth/me")).json().id;
    await f.grant(adminId, "clients.details");
    const res = await f.call(admin, "GET", `/api/clients/${f.northwind}/meetings?${range()}`);
    expect(res.statusCode).toBe(200);
    const items: Meeting[] = res.json().items;
    expect(items.map((m) => m.topic)).toContain("Q1 campaign kickoff");
    expect(items.every((m) => m.actions.length === 0)).toBe(true);
  });

  it("hides a client the viewer can't open", async () => {
    const { f, admin } = fixture();
    const res = await f.call(admin, "GET", `/api/clients/${f.blueDune}/meetings?${range()}`);
    expect(res.statusCode).toBe(404);
  });
});
