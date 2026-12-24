import { expect, it } from "vitest";
import { z } from "zod";
import { signInAs } from "../support/people";
import { clientFixture, data } from "../support/mcp/client-accounts";
import { inspectProof } from "../support/mcp/confirmations.repository";
import { apply, prepare, confirm } from "../support/mcp/changes";

const fixture = clientFixture();
const idOnly = z.object({ id: z.uuid() });
const date = (day: number) => new Date(Date.now() + day * 86400000).toISOString().slice(0, 10);
const timeZone = "Europe/London";
const slots = z.object({ items: z.array(z.object({ startsAt: z.string() })) });
it("reads bounded company data, requests and answers meetings and picks by recipient without an emailed link", async () => {
  const { connect, call, cookie, clientId } = fixture();
  const { send } = await connect();
  for (const name of ["my_overview", "my_projects", "my_forms", "my_content"])
    await data(send, name);
  const calendar = await data(send, "my_calendar", {
    from: date(1),
    to: date(10),
    duration: 30,
    zone: timeZone,
  });
  expect(slots.parse(calendar.openTimes).items.length).toBeGreaterThan(0);
  const timed = {
    topic: "Budget",
    startsAt: date(20) + "T10:00:00Z",
    durationMinutes: 30,
    timeZone,
  };
  expect(await (await send({ name: "request_meeting", args: timed })).json()).not.toHaveProperty(
    "result.structuredContent",
  );
  const request = await apply(send, "request_meeting", { topic: "Budget" });
  expect(await data(send, "get_my_meeting", { id: request })).toMatchObject({
    topic: "Budget",
    status: "pending",
    startsAt: null,
    actions: ["edit", "withdraw"],
  });
  const attendee = { kind: "client", clientAccountId: clientId };
  const proposal = await call(cookie, "POST", "/api/meetings", {
    mode: "proposal",
    attendee,
    topic: "Review",
    notes: "private sentinel",
    startsAt: date(60) + "T10:00:00Z",
    durationMinutes: 30,
    timeZone,
  });
  const meeting = idOnly.parse(proposal.json());
  await data(send, "get_my_meeting", meeting);
  await apply(send, "respond_to_my_meeting", { ...meeting, answer: "confirm" });
  expect(await data(send, "get_my_meeting", meeting)).toMatchObject({ status: "confirmed" });
  const manager = await signInAs(fixture().portal.app, "account_manager", "demo");
  const sent = await call(manager, "POST", "/api/meetings/booking-requests", {
    attendee,
    topic: "Planning",
    notes: "private sentinel",
    durationMinutes: 30,
    windowDays: 14,
  });
  const booking = z.array(idOnly).parse(sent.json())[0]!;
  expect(await data(send, "list_my_booking_requests")).toMatchObject({ items: [booking] });
  const options = z
    .object({ items: z.array(z.object({ slots })) })
    .parse(await data(send, "list_my_booking_requests", booking));
  expect(options.items[0]!.slots.items.length).toBeGreaterThan(0);
  const picked = options.items[0]!.slots.items.at(-1)!;
  const other = await connect(await fixture().login("blue-dune"));
  expect(
    await (
      await other.send({ name: "pick_meeting_time", args: { ...booking, ...picked, timeZone } })
    ).json(),
  ).toHaveProperty("result.isError", true);
  const id = await apply(send, "pick_meeting_time", { ...booking, ...picked, timeZone });
  expect(await data(send, "get_my_meeting", { id })).toMatchObject({
    status: "confirmed",
    topic: "Planning",
  });
});
it("sends once across replicas and only marks the owner's chat and notifications read", async () => {
  const { connect, call, cookie } = fixture();
  const { send } = await connect();
  const { contacts } = await data(send, "my_messages");
  const recipient = z
    .object({ items: z.array(z.object({ userId: z.uuid(), name: z.string() })) })
    .parse(contacts).items[0]!;
  const proof = await prepare(send, "send_my_message", {
    recipientId: recipient.userId,
    body: "Hello agency",
  });
  expect(proof.summary).toContain(recipient.name);
  const result = await confirm(send, proof);
  expect(result).toHaveProperty("result.structuredContent.status", "applied");
  expect(await confirm((opts) => send(opts, true), proof)).toEqual(result);
  const tracked = await inspectProof(fixture().portal, proof.code);
  expect(tracked?.events.map((e) => e.action)).toEqual(["connected_app.message_sent"]);
  expect(tracked?.row.details).toBeNull();
  expect(JSON.stringify(tracked?.calls)).not.toContain("Hello agency");
  const chat = z.object({ items: z.array(idOnly) }).parse((await data(send, "my_messages")).chats)
    .items[0]!;
  const messages = await data(send, "my_messages", chat);
  const { items } = z
    .object({ items: z.array(z.object({ body: z.string(), seq: z.number() })) })
    .parse(messages.thread);
  expect(items.filter((item) => item.body === "Hello agency")).toHaveLength(1);
  await apply(send, "send_my_message", { ...chat, body: "Following up" });
  const announcement = idOnly.parse(
    (
      await call(cookie, "POST", "/api/announcements", {
        audience: "clients",
        title: "Hello",
        body: "Company news",
        everyone: true,
        email: false,
      })
    ).json(),
  );
  expect(await data(send, "get_my_announcement", announcement)).toMatchObject({
    body: "Company news",
  });
  await data(send, "my_notifications");
  for (const [name, args] of [
    ["mark_my_messages_read", { ...chat, seq: items.at(-1)!.seq }],
    ["mark_my_notifications_read", { all: true }],
  ] as const)
    expect(await (await send({ name, args })).json()).toHaveProperty(
      "result.structuredContent.status",
      "applied",
    );
  expect(await data(send, "my_notifications")).toMatchObject({ unread: 0 });
});
it("limits a separately approved teammate to their own chats and marks", async () => {
  const { connect, login, call, owner: ownerSession } = fixture();
  const teammate = await login("teammate");
  const { send, page } = await connect(teammate, [
    "my_messages:read",
    "my_messages:write",
    "my_sending:write",
  ]);
  expect(page).not.toContain("my_notifications:read");
  const { contacts } = await data(send, "my_messages");
  const staff = z.object({ items: z.array(z.object({ userId: z.uuid() })) }).parse(contacts)
    .items[0]!;
  const ownerChat = idOnly.parse(
    (
      await call(ownerSession, "POST", "/api/messages/chats", {
        kind: "person",
        userId: staff.userId,
      })
    ).json(),
  );
  for (const [name, args] of [
    ["my_messages", ownerChat],
    ["mark_my_messages_read", { ...ownerChat, seq: 0 }],
    ["send_my_message", { ...ownerChat, body: "Private" }],
  ] as const)
    expect(await (await send({ name, args })).json()).not.toHaveProperty(
      "result.structuredContent",
    );
  await apply(send, "send_my_message", { recipientId: staff.userId, body: "From a teammate" });
  const mine = z.object({ items: z.array(idOnly) }).parse((await data(send, "my_messages")).chats);
  expect(mine.items).toHaveLength(1);
  expect(mine.items[0]!.id).not.toBe(ownerChat.id);
  const thread = await data(send, "my_messages", mine.items[0]!);
  expect(thread.thread).toMatchObject({ items: [{ body: "From a teammate" }] });
  expect(
    (await call(ownerSession, "GET", "/api/messages/chats/" + mine.items[0]!.id)).statusCode,
  ).toBe(404);
});
it("only the owner manages the team, with named, single-use proposals and immediate loss of removed access", async () => {
  const { connect, login, portal } = fixture();
  const { send } = await connect();
  const teammate = await connect(await login("teammate"), ["my_forms:read"]);
  const email = "new-team-member@example.test";
  const proof = await prepare(send, "invite_teammate", { email });
  expect(proof.summary).toContain(email);
  expect(portal.mail.lastTo(email)).toBeFalsy();
  const first = await confirm(send, proof);
  const { id } = z.object({ result: z.object({ structuredContent: idOnly }) }).parse(first)
    .result.structuredContent;
  await portal.mailSettled();
  expect(portal.mail.lastTo(email)).toBeTruthy();
  expect(await confirm(send, proof)).toEqual(first);
  const revoke = await prepare(send, "revoke_team_invite", { id });
  expect(revoke.summary).toContain(email);
  await apply(send, "resend_team_invite", { id });
  expect(await confirm(send, revoke)).toHaveProperty("result.isError", true);
  await apply(send, "revoke_team_invite", { id });
  const team = await data(send, "my_team");
  const people = z.array(idOnly.extend({ isOwner: z.boolean() })).parse(team.people);
  const member = people.find((person) => !person.isOwner)!;
  expect(
    await (
      await send({
        name: "remove_teammate",
        args: { id: people.find((person) => person.isOwner)!.id },
      })
    ).json(),
  ).toHaveProperty("result.isError", true);
  await apply(send, "remove_teammate", { id: member.id });
  expect((await teammate.send({})).status).toBe(401);
});
