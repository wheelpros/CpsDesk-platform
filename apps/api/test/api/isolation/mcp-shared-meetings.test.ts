import { expect, it, beforeAll } from "vitest";
import { mcpFixture } from "../support/mcp/fixture";
import { data } from "../support/mcp/client-accounts";
import { staffConnection } from "../support/mcp/staff-reads";
import { apply, prepare, confirm, type Send } from "../support/mcp/changes";
import { inspectProof } from "../support/mcp/confirmations.repository";
import { caller } from "../support/people";
import { signIn } from "../support/test-app";
import { DEMO_PASSWORD } from "@cpsdesk/db";
import { withoutAuditInsert } from "../support/mcp/audit-failure.repository";
import type { Meeting } from "@cpsdesk/contracts";

const fixture = mcpFixture(false, true, true, true, false, true);
let send: Send;
const guest = { kind: "guest", name: "Test", email: "booking@example.test" };
const booking = { attendee: guest, topic: "Check schedule", durationMinutes: 30, windowDays: 7 };
const time = (days: number) => new Date(Date.now() + days * 86400000).toISOString();

async function get(path: string) {
  const { cookie, portal } = fixture();
  return (await caller(portal.app, "demo")(cookie, "GET", "/api/" + path)).json();
}
async function view(token: string) {
  const { cookie, portal } = fixture();
  return caller(portal.app, "demo")(cookie, "POST", "/api/booking/view", { token });
}
beforeAll(async () => {
  send = await staffConnection(fixture, ["meetings:write"]);
});

it("proposes, books and cancels meetings without allowing forced overlaps", async () => {
  const clientAccountId = (await get("clients")).items[0].id;
  const meeting = {
    attendee: { kind: "client", clientAccountId },
    topic: "Launch",
    startsAt: time(60),
    durationMinutes: 30,
    timeZone: "Europe/London",
  };
  const proposed = await apply(send, "propose_meeting", meeting);
  expect(await get("meetings/" + proposed)).toMatchObject({ status: "pending" });
  const id = await apply(send, "add_meeting", {
    ...meeting,
    attendee: { ...guest, email: "calendar@example.test" },
    startsAt: time(61),
  });
  expect(await get("meetings/" + id)).toMatchObject({ status: "confirmed" });
  expect(
    await (await send({ name: "add_meeting", args: { ...meeting, force: true } })).json(),
  ).not.toHaveProperty("result.structuredContent");
  const { summary } = await prepare(send, "cancel_meeting", { id, reason: "Moved" });
  expect(summary).toContain('id = "Launch" (');
  expect(summary).toContain('attendee = "Test"');
  await apply(send, "cancel_meeting", { id, reason: "Moved" });
  expect(await get("meetings/" + id)).toMatchObject({ status: "cancelled" });
});

it("names the chosen person at the client before booking them", async () => {
  const clientAccountId = (await get("clients")).items[0].id;
  const [member] = await get("clients/" + clientAccountId + "/members");
  const meeting = {
    attendee: { kind: "client", clientAccountId, memberId: member.id },
    topic: "With one person",
    startsAt: time(62),
    durationMinutes: 30,
    timeZone: "Europe/London",
  };
  const { summary } = await prepare(send, "add_meeting", meeting);
  expect(summary).toContain('member id = "' + member.name + '" (');
  const id = await apply(send, "add_meeting", meeting);
  expect(await get("meetings/" + id)).toMatchObject({ attendee: { member: { id: member.id } } });
});

it("answers an actual client request through the meeting service", async () => {
  const pending = (await get("meetings/upcoming")).items.find((row: Meeting) =>
    row.actions.includes("decline"),
  );
  expect(pending).toBeDefined();
  const proof = await prepare(send, "respond_to_meeting", {
    id: pending.id,
    answer: "decline",
    message: "Try next week",
  });
  expect(await confirm(send, proof)).toHaveProperty("result.structuredContent.id", pending.id);
  expect((await inspectProof(fixture().portal, proof.code))?.events).toEqual([
    { action: "meeting.declined", requestId: expect.any(String) },
  ]);
  expect((await get("meetings/upcoming")).items).not.toContainEqual(
    expect.objectContaining({ id: pending.id }),
  );
});

it("gives a client's request its time, naming who asked, and lists it until then", async () => {
  const { portal } = fixture();
  const client = await signIn(portal.app, "demo", DEMO_PASSWORD, "blue-dune@acme.test");
  const asClient = caller(portal.app, "demo");
  const { id } = (
    await asClient(client, "POST", "/api/my-meetings", { topic: "Spring ideas", notes: "" })
  ).json();
  const own = await staffConnection(fixture, ["meetings:read", "meetings:write"]);
  const waiting = { id, startsAt: null, durationMinutes: null };
  for (const name of ["list_meetings", "list_pending_approvals"])
    expect((await data(own, name)).items).toContainEqual(expect.objectContaining(waiting));
  expect(await data(own, "get_meeting", { id })).toMatchObject({ ...waiting, endsAt: null });
  expect(
    await (
      await own({ name: "respond_to_meeting", args: { id, answer: "confirm", message: null } })
    ).json(),
  ).toHaveProperty("result.isError", true);

  const args = {
    id,
    mode: "proposal",
    startsAt: time(63),
    durationMinutes: 30,
    timeZone: "Europe/London",
  };
  const { requester } = await get("meetings/" + id);
  const { summary } = await prepare(own, "set_meeting_time", args);
  expect(summary).toContain('id = "Spring ideas" (');
  expect(summary).toContain('member = "' + requester.name + '"');
  expect(await apply(own, "set_meeting_time", args)).toBe(id);
  expect(await get("meetings/" + id)).toMatchObject({
    status: "pending",
    startsAt: args.startsAt,
    attendee: { member: { id: requester.id } },
  });
});

it("rotates one booking link, never exposes its token and does not resend on retry", async () => {
  const { portal } = fixture();
  const token = () => /#token=([\w-]+)/.exec(portal.mail.lastTo(guest.email)!.text)![1]!;
  const proof = await prepare(send, "send_booking_request", booking);
  expect(portal.mail.lastTo(guest.email)).toBeUndefined();
  const receipt = await confirm(send, proof);
  expect(receipt).toHaveProperty("result.structuredContent.status", "applied");
  const id = (await get("meetings/booking-requests"))[0].id;
  await portal.mailSettled();
  const previous = token();
  expect(JSON.stringify(receipt)).not.toContain(previous);
  expect((await view(previous)).statusCode).toBe(200);
  const resend = await prepare(send, "resend_booking_request", { id });
  expect(resend.summary).toContain('id = "Check schedule" (');
  expect(resend.summary).toContain('guest email = "' + guest.email + '"');
  expect(await confirm(send, resend)).toHaveProperty("result.structuredContent.id", id);
  await portal.mailSettled();
  const next = token();
  expect(next).not.toBe(previous);
  expect((await view(previous)).statusCode).toBe(404);
  expect((await view(next)).json()).toMatchObject({ state: "open" });
  expect(await confirm(send, resend)).toHaveProperty("result.structuredContent.id", id);
  await portal.mailSettled();
  expect(portal.mail.sent.filter((m) => m.to === guest.email)).toHaveLength(2);
  await apply(send, "withdraw_booking_request", { id });
  expect((await view(next)).json()).toMatchObject({ state: "closed" });
  expect(
    await (await send({ name: "resend_booking_request", args: { id } })).json(),
  ).toHaveProperty("result.isError", true);
});

it("never sends email or stores a request if recording the confirmed call fails", async () => {
  const { portal } = fixture();
  const before = await get("meetings/booking-requests");
  const email = "rollback@example.test";
  const proof = await prepare(send, "send_booking_request", {
    ...booking,
    attendee: { ...guest, email },
  });
  await withoutAuditInsert(portal, () => confirm(send, proof));
  await portal.mailSettled();
  expect(portal.mail.lastTo(email)).toBeUndefined();
  expect(await get("meetings/booking-requests")).toEqual(before);
  expect(await confirm(send, proof)).toMatchObject({ result: { isError: true } });
});
