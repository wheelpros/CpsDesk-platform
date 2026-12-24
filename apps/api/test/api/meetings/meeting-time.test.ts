import { meetingSchema } from "@cpsdesk/contracts";
import { meetings, withTenant } from "@cpsdesk/db";
import { describe, expect, it } from "vitest";
import { clientPerson } from "../support/client-person";
import { signInAs } from "../support/people";
import { meetingFixture } from "./meeting-fixture";

const fixture = meetingFixture();
const owner = () => signInAs(fixture().testApp.app, "client");
const member = () => clientPerson(fixture().f, fixture().testApp);

async function requestFrom(cookie: string, topic = "Talk about spring") {
  const { f } = fixture();
  const res = await f.call(cookie, "POST", "/api/my-meetings", { topic, notes: "Two ideas" });
  expect(res.statusCode).toBe(201);
  return res.json().id as string;
}

const timing = (over: object = {}) => ({
  mode: "proposal",
  topic: "Talk about spring",
  notes: "Two ideas",
  startsAt: fixture().nextSlot(),
  durationMinutes: 30,
  timeZone: "Europe/London",
  version: 1,
  ...over,
});
const setTime = (id: string, body: object) =>
  fixture().f.call(fixture().manager, "POST", `/api/meetings/${id}/time`, body);

const idsIn = (reply: { json: () => { items: { id: string }[] } }) =>
  reply.json().items.map((item) => item.id);

describe("a request waiting for a time", () => {
  it("is counted as needing an answer, and is on nobody's calendar", async () => {
    const { f, manager } = fixture();
    const cookie = await owner();
    const before = (await f.call(manager, "GET", "/api/meetings/upcoming")).json().counts;
    const id = await requestFrom(cookie);
    const upcoming = await f.call(manager, "GET", "/api/meetings/upcoming");
    expect(upcoming.json().counts.needsAnswer).toBe(before.needsAnswer + 1);
    expect(idsIn(upcoming)).toContain(id);
    const range = "from=2026-12-01&to=2026-12-31";
    for (const [reader, path] of [
      [manager, `/api/meetings?${range}`],
      [cookie, `/api/my-meetings?${range}`],
      [manager, `/api/clients/${f.northwind}/meetings?${range}`],
    ] as const) {
      const res = await f.call(reader, "GET", path);
      expect(res.statusCode).toBe(200);
      expect(idsIn(res)).not.toContain(id);
    }
  });

  it("can't be confirmed as it is, but can be declined with a message", async () => {
    const { f, testApp, manager } = fixture();
    const cookie = await owner();
    const id = await requestFrom(cookie, "Too soon");
    const answer = (body: object) => f.call(manager, "POST", `/api/meetings/${id}/answer`, body);
    expect(
      (await answer({ answer: "confirm", message: "", version: 1, force: true })).statusCode,
    ).toBe(403);
    const declined = await answer({ answer: "decline", message: "After the launch", version: 1 });
    expect(declined.json()).toMatchObject({ status: "declined", startsAt: null });
    await testApp.mailSettled();
    const mail = testApp.mail.lastTo("client@acme.test");
    expect(mail?.text).toContain("After the launch");
    expect(mail?.text).not.toContain("When:");
    const [notice] = (await f.call(cookie, "GET", "/api/notifications")).json().items;
    expect(notice).toMatchObject({ type: "meetings.declined", target: { id } });
    expect(notice.params).not.toHaveProperty("startsAt");
  });

  it("is refused by the database once confirmed or sent by staff", async () => {
    const { f } = fixture();
    const base = {
      agencyId: f.acmeId,
      clientAccountId: f.northwind,
      source: "request",
      topic: "No time",
    } as const;
    for (const row of [
      { ...base, requestedBy: "client", status: "confirmed" },
      { ...base, requestedBy: "staff" },
      { ...base, requestedBy: "client", durationMinutes: 30 },
    ] as const) {
      await expect(
        withTenant(f.owner.db, f.acmeId, (tx) => tx.insert(meetings).values(row)),
      ).rejects.toMatchObject({ cause: { constraint: "meetings_time_check" } });
    }
  });
});

describe("staff setting the time", () => {
  it("asks whoever sent the request to confirm it, on the same meeting", async () => {
    const { f, testApp, manager } = fixture();
    const asker = await member();
    const id = await requestFrom(asker.cookie);
    const body = timing();
    const res = await setTime(id, body);
    expect(res.statusCode).toBe(200);
    expect(res.json()).toStrictEqual(meetingSchema.parse(res.json()));
    expect(res.json()).toMatchObject({
      id,
      status: "pending",
      startsAt: new Date(body.startsAt).toISOString(),
      attendee: { member: { id: asker.id } },
      requester: { id: asker.id },
      viewerState: "waiting_on_them",
      actions: ["edit", "cancel"],
    });
    const url = `/api/my-meetings/${id}`;
    expect((await f.call(asker.cookie, "GET", url)).json()).toMatchObject({
      viewerState: "needs_answer",
      actions: ["confirm", "decline"],
    });
    const confirmed = await f.call(asker.cookie, "POST", `${url}/answer`, {
      answer: "confirm",
      message: "",
      version: 2,
    });
    expect(confirmed.json()).toMatchObject({ status: "confirmed" });
    await testApp.mailSettled();
    const mail = testApp.mail.lastTo("account-manager@acme.test");
    expect(mail?.subject).toBe("Meeting confirmed: Talk about spring");
    expect(mail?.attachments?.[0]?.content).toContain("METHOD:REQUEST");
    const upcoming = (await f.call(manager, "GET", "/api/meetings/upcoming")).json().items;
    expect(upcoming.filter((m: { id: string }) => m.id === id)).toHaveLength(1);
  });

  it("closes the meeting when the client declines the time", async () => {
    const { f } = fixture();
    const cookie = await owner();
    const id = await requestFrom(cookie);
    await setTime(id, timing());
    const res = await f.call(cookie, "POST", `/api/my-meetings/${id}/answer`, {
      answer: "decline",
      message: "",
      version: 2,
    });
    expect(res.json()).toMatchObject({ status: "declined", actions: [] });
  });

  it("books it at once with someone else at the client, and sends the invite", async () => {
    const { testApp } = fixture();
    const chosen = await member();
    const id = await requestFrom(await owner(), "Book me");
    const res = await setTime(
      id,
      timing({ mode: "direct", topic: "Spring plan", memberId: chosen.id }),
    );
    expect(res.json()).toMatchObject({
      status: "confirmed",
      topic: "Spring plan",
      host: { name: expect.any(String) },
      attendee: { member: { id: chosen.id } },
    });
    await testApp.mailSettled();
    const mail = testApp.mail.lastTo("client@acme.test");
    expect(mail?.subject).toBe("Meeting booked: Spring plan");
    expect(mail?.attachments?.[0]?.content).toContain("METHOD:REQUEST");
  });

  it("warns about a clash, refuses a stale version and a time that has passed", async () => {
    const { f, manager, booking } = fixture();
    const taken = booking();
    expect((await f.call(manager, "POST", "/api/meetings", taken)).statusCode).toBe(201);
    const id = await requestFrom(await owner());
    const over = { startsAt: taken.startsAt };
    const clash = await setTime(id, timing(over));
    expect(clash.statusCode).toBe(409);
    expect(clash.json().error.code).toBe("meeting_clash");
    const past = await setTime(id, timing({ startsAt: "2026-01-01T10:00:00Z" }));
    expect(past.json().error.code).toBe("time_passed");
    expect((await setTime(id, timing({ version: 9 }))).statusCode).toBe(409);
    expect((await setTime(id, timing({ ...over, force: true }))).statusCode).toBe(200);
    expect((await setTime(id, timing({ version: 2 }))).statusCode).toBe(403);
  });

  it("is only for staff who may book, and only with that client's people", async () => {
    const { f, admin } = fixture();
    const cookie = await owner();
    const id = await requestFrom(cookie);
    for (const other of [admin, cookie]) {
      const res = await f.call(other, "POST", `/api/meetings/${id}/time`, timing());
      expect(res.statusCode).toBe(403);
    }
    expect((await setTime(id, timing({ memberId: crypto.randomUUID() }))).statusCode).toBe(404);
  });
});
