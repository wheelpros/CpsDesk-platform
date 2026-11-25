import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { signInAs } from "../support/people";
import { projectFixtures, type ProjectFixtures } from "../support/project-fixtures";
import { hostOf, originOf, startTestApp, type TestApp } from "../support/test-app";

let testApp: TestApp;
let f: ProjectFixtures;
let manager: string;

beforeAll(async () => {
  testApp = await startTestApp();
  f = await projectFixtures(testApp);
  manager = await signInAs(testApp.app, "account_manager");
}, 120_000);

afterAll(async () => {
  await f?.close();
  await testApp?.close();
});

/** Anyone holding the link, signed in or not. */
const visitor = (url: string, payload: object) =>
  testApp.app.inject({
    method: "POST",
    url,
    payload,
    headers: { host: hostOf("acme"), origin: originOf("acme") },
  });

const day = (offset: number) =>
  new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10);

async function sendLink(
  attendee: object,
  topic: string,
): Promise<{ token: string; email: string }> {
  const res = await f.call(manager, "POST", "/api/meetings/booking-requests", {
    attendee,
    topic,
    notes: "",
    durationMinutes: 30,
    windowDays: 14,
  });
  expect(res.statusCode).toBe(201);
  await testApp.mailSettled();
  const to = "email" in attendee ? String(attendee.email) : "client@acme.test";
  const mail = testApp.mail.lastTo(to)!;
  expect(mail.subject).toBe(`Pick a time to meet: ${topic}`);
  return { token: /#token=([\w-]+)/.exec(mail.text)![1]!, email: to };
}

const guest = { kind: "guest", name: "Sam Guest", email: "sam@example.com" };

describe("booking links", () => {
  it("let a guest see the request and the host's open times without signing in", async () => {
    const { token } = await sendLink(guest, "Intro call");
    const view = await visitor("/api/booking/view", { token });
    expect(view.json()).toMatchObject({
      state: "open",
      topic: "Intro call",
      attendeeName: "Sam Guest",
    });
    const times = await visitor("/api/booking/open-times", {
      token,
      from: day(5),
      to: day(9),
      zone: "Europe/London",
    });
    expect(times.json().slots.length).toBeGreaterThan(0);
  });

  it("book the picked time once, tell the host and send both sides an invite", async () => {
    const { token } = await sendLink(guest, "Pricing chat");
    const slots = (
      await visitor("/api/booking/open-times", {
        token,
        from: day(5),
        to: day(9),
        zone: "Europe/London",
      })
    ).json().slots;
    const pick = (startsAt: string) =>
      visitor("/api/booking/pick", {
        token,
        startsAt,
        timeZone: "Europe/London",
        message: "Thanks",
      });
    const picked = await pick(slots[0].startsAt);
    expect(picked.json()).toMatchObject({ state: "picked", meetingStartsAt: slots[0].startsAt });
    expect((await pick(slots[1].startsAt)).statusCode).toBe(409);
    await testApp.mailSettled();
    expect(testApp.mail.lastTo("account-manager@acme.test")?.subject).toBe(
      "Time picked: Pricing chat",
    );
    expect(testApp.mail.lastTo("sam@example.com")?.attachments?.[0]?.content).toContain(
      "METHOD:REQUEST",
    );
    const meetings = (await f.call(manager, "GET", "/api/meetings/upcoming")).json().items;
    expect(meetings.find((m: { topic: string }) => m.topic === "Pricing chat")).toMatchObject({
      status: "confirmed",
      source: "booking",
    });
  });

  it("let only one of two links picked at once take the same time", async () => {
    const tokens = [
      (await sendLink({ ...guest, email: "one@example.com" }, "Race one")).token,
      (await sendLink({ ...guest, email: "two@example.com" }, "Race two")).token,
    ];
    const open = await visitor("/api/booking/open-times", {
      token: tokens[0],
      from: day(5),
      to: day(9),
      zone: "Europe/London",
    });
    const { startsAt } = open.json().slots[0];
    const picked = await Promise.all(
      tokens.map((token) =>
        visitor("/api/booking/pick", { token, startsAt, timeZone: "Europe/London", message: "" }),
      ),
    );
    expect(picked.map((res) => res.statusCode).sort()).toEqual([200, 409]);
    const lost = picked.findIndex((res) => res.statusCode === 409);
    expect(picked[lost]!.json().error.code).toBe("slot_taken");
    const view = await visitor("/api/booking/view", { token: tokens[lost] });
    expect(view.json().state).toBe("open");
  });

  it("go to a client's owner, and stop working once withdrawn", async () => {
    const { token } = await sendLink(
      { kind: "client", clientAccountId: f.northwind },
      "Quarterly review",
    );
    const list = (await f.call(manager, "GET", "/api/meetings/booking-requests")).json();
    const request = list.find((r: { topic: string }) => r.topic === "Quarterly review");
    expect(request).toMatchObject({
      status: "open",
      expired: false,
      attendee: { name: "Northwind Trading" },
    });
    await f.call(manager, "POST", `/api/meetings/booking-requests/${request.id}/cancel`);
    expect((await visitor("/api/booking/view", { token })).json().state).toBe("closed");
  });

  it("answer an unknown link with a 404 and a time outside the open ones with a 409", async () => {
    expect((await visitor("/api/booking/view", { token: "x".repeat(43) })).statusCode).toBe(404);
    const { token } = await sendLink(guest, "Late call");
    const res = await visitor("/api/booking/pick", {
      token,
      startsAt: `${day(6)}T02:00:00Z`,
      timeZone: "Europe/London",
      message: "",
    });
    expect(res.statusCode).toBe(409);
  });
});
