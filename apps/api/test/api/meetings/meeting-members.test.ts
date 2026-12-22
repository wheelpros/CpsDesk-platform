import { hash } from "@node-rs/argon2";
import { clientMemberSchema, meetingSchema } from "@cpsdesk/contracts";
import { DEMO_PASSWORD, eq, users, withTenant } from "@cpsdesk/db";
import { describe, expect, it } from "vitest";
import { signInAs } from "../support/people";
import { signIn } from "../support/test-app";
import { meetingFixture } from "./meeting-fixture";

const fixture = meetingFixture();
let made = 0;

/** Someone on Northwind's team; without a password they were invited and never joined. */
async function person({ joined = true } = {}) {
  const { f, testApp } = fixture();
  const email = `member-${++made}@northwind.test`;
  const [row] = await withTenant(f.owner.db, f.acmeId, async (tx) =>
    tx
      .insert(users)
      .values({
        agencyId: f.acmeId,
        kind: "client",
        clientAccountId: f.northwind,
        name: `Member ${made}`,
        email,
        passwordHash: joined ? await hash(DEMO_PASSWORD) : null,
      })
      .returning(),
  );
  const cookie = joined ? await signIn(testApp.app, "acme", DEMO_PASSWORD, email) : "";
  return { id: row!.id, name: row!.name, email, cookie };
}

const owner = () => signInAs(fixture().testApp.app, "client");
const withMember = (memberId: string) => ({
  attendee: { kind: "client", clientAccountId: fixture().f.northwind, memberId },
});

async function book(over: object) {
  const { f, manager, booking } = fixture();
  const res = await f.call(manager, "POST", "/api/meetings", booking(over));
  expect(res.statusCode).toBe(201);
  return res.json().id as string;
}

/** The kinds of notice someone has about one meeting. */
async function noticesOf(cookie: string, id: string): Promise<string[]> {
  const page = (await fixture().f.call(cookie, "GET", "/api/notifications")).json();
  return page.items
    .filter((item: { target: { id: string } }) => item.target.id === id)
    .map((item: { type: string }) => item.type);
}

describe("choosing who at a client a meeting is with", () => {
  it("offers people who have joined, the owner first, and nobody still invited", async () => {
    const { f, manager } = fixture();
    const member = await person();
    const invited = await person({ joined: false });
    const list = (await f.call(manager, "GET", `/api/clients/${f.northwind}/members`)).json();
    expect(list).toStrictEqual(clientMemberSchema.array().parse(list));
    expect(list[0].isOwner).toBe(true);
    const ids = list.map((one: { id: string }) => one.id);
    expect(ids).toContain(member.id);
    expect(ids).not.toContain(invited.id);
    const res = await f.call(manager, "POST", "/api/meetings", {
      ...fixture().booking(),
      ...withMember(invited.id),
    });
    expect(res.statusCode).toBe(404);
  });

  it("tells and asks only that person, while the owner can see it", async () => {
    const { f } = fixture();
    const member = await person();
    const boss = await owner();
    const id = await book({ mode: "proposal", ...withMember(member.id) });
    expect(await noticesOf(member.cookie, id)).toEqual(["meetings.proposed"]);
    expect(await noticesOf(boss, id)).toEqual([]);

    const seen = (await f.call(boss, "GET", `/api/my-meetings/${id}`)).json();
    expect(seen).toStrictEqual(meetingSchema.parse(seen));
    expect(seen).toMatchObject({
      attendee: { member: { id: member.id, name: member.name } },
      viewerState: "waiting_on_them",
      actions: [],
    });
    const url = `/api/my-meetings/${id}/answer`;
    const answer = { answer: "confirm", message: "", version: 1 };
    expect((await f.call(boss, "POST", url, answer)).statusCode).toBeGreaterThanOrEqual(400);
    expect((await f.call(member.cookie, "POST", url, answer)).json().status).toBe("confirmed");
  });

  it("hands a meeting to someone else, telling both", async () => {
    const { f, manager, nextSlot } = fixture();
    const [first, second] = [await person(), await person()];
    const id = await book(withMember(first.id));
    const edit = {
      topic: "Launch plan",
      notes: "",
      startsAt: nextSlot(),
      durationMinutes: 30,
      timeZone: "Europe/London",
      version: 1,
    };
    const moved = await f.call(manager, "PUT", `/api/meetings/${id}`, {
      ...edit,
      memberId: second.id,
    });
    expect(moved.json().attendee.member.id).toBe(second.id);
    expect(await noticesOf(first.cookie, id)).toEqual(["meetings.handed_over", "meetings.booked"]);
    expect(await noticesOf(second.cookie, id)).toEqual(["meetings.booked"]);

    const kept = await f.call(manager, "PUT", `/api/meetings/${id}`, { ...edit, version: 2 });
    expect(kept.json().attendee.member.id).toBe(second.id);
    expect(await noticesOf(second.cookie, id)).toEqual(["meetings.moved", "meetings.booked"]);
  });

  it("goes back to the owner when that person leaves the team", async () => {
    const { f } = fixture();
    const member = await person();
    const id = await book({ mode: "proposal", ...withMember(member.id) });
    await withTenant(f.owner.db, f.acmeId, (tx) => tx.delete(users).where(eq(users.id, member.id)));
    const seen = (await f.call(await owner(), "GET", `/api/my-meetings/${id}`)).json();
    expect(seen).toMatchObject({ attendee: { member: null }, viewerState: "needs_answer" });
  });

  it("emails a booking link to that person and books the picked time with them", async () => {
    const { f, manager, testApp } = fixture();
    const member = await person();
    const sent = await f.call(manager, "POST", "/api/meetings/booking-requests", {
      ...withMember(member.id),
      topic: "Pick with me",
      notes: "",
      durationMinutes: 30,
      windowDays: 14,
    });
    expect(sent.json()[0].attendee.member).toEqual({ id: member.id, name: member.name });
    await testApp.mailSettled();
    const token = /#token=([\w-]+)/.exec(testApp.mail.lastTo(member.email)!.text)![1]!;
    const day = (offset: number) =>
      new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10);
    const zone = "Europe/London";
    const times = { token, from: day(5), to: day(9), zone };
    const { slots } = (await f.call("", "POST", "/api/booking/open-times", times)).json();
    const pick = { token, startsAt: slots[0].startsAt, timeZone: zone, message: "" };
    expect((await f.call("", "POST", "/api/booking/pick", pick)).json().state).toBe("picked");
    const mine = (await f.call(member.cookie, "GET", "/api/my-meetings/upcoming")).json().items;
    expect(mine.find((m: { topic: string }) => m.topic === "Pick with me")).toMatchObject({
      attendee: { member: { id: member.id } },
      actions: ["cancel"],
    });
  });
});
