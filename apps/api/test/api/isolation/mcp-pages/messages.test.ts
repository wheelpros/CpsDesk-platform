import { randomUUID } from "node:crypto";
import { beforeAll, expect, it } from "vitest";
import { messageSearchOutput } from "@cpsdesk/contracts";
import { apply, confirm, prepare, type Send } from "../../support/mcp/changes";
import { inspectProof } from "../../support/mcp/confirmations.repository";
import { discoveredTools } from "../../support/mcp/discovery";
import { pageToolsFixture } from "../../support/mcp/fixture";
import { STALE, allow, read, refused } from "../../support/mcp/page-tools";
import { staffConnection } from "../../support/mcp/staff-reads";
import { message, staffRecords, type Records } from "../../support/mcp/staff-records";
import { caller, signInAs } from "../../support/people";
import { signIn } from "../../support/test-app";

const fixture = pageToolsFixture();
let director: Send;
let own: Records;
let foreign: { chat: string; message: string };

type Listed = { id: string; body: string; deleted: boolean };
const messagesIn = async (cookie: string, chat: string, host = "demo"): Promise<Listed[]> =>
  (await caller(fixture().portal.app, host)(cookie, "GET", "/api/messages/chats/" + chat)).json()
    .items;
const say = async (body: string, cookie = fixture().cookie) =>
  (
    await caller(fixture().portal.app, "demo")(
      cookie,
      "POST",
      `/api/messages/chats/${own.chat}/messages`,
      { body, replyToId: null, link: null, clientRef: randomUUID() },
    )
  ).json().id as string;
const said = async (id: string) =>
  (await messagesIn(fixture().cookie, own.chat)).find((item) => item.id === id)!;

beforeAll(async () => {
  const { portal } = fixture();
  own = await staffRecords(portal, "demo");
  const { chat } = await staffRecords(portal, "beta");
  const [theirs] = await messagesIn(await signIn(portal.app, "beta"), chat, "beta");
  foreign = { chat, message: theirs!.id };
  director = await staffConnection(fixture, ["messages:read", "chat_management:write"]);
});

it("needs its own approval to change sent messages, and none to search", async () => {
  const older = await staffConnection(fixture, [
    "messages:read",
    "messages:write",
    "chat_sending:write",
  ]);
  const names = (await discoveredTools(older)).map((tool) => tool.name);
  expect(names).toContain("search_messages");
  for (const name of ["edit_my_message", "mute_chat", "set_message_settings"])
    expect(names).not.toContain(name);
});

it("searches the person's own chats only", async () => {
  await say("Lighthouse budget");
  const found = messageSearchOutput.parse(await read(director, "search_messages", { q: "lighth" }));
  expect(found).toMatchObject({ total: 1, items: [{ chatId: own.chat }] });
  const all = await read(director, "search_messages", { q: message.slice(0, 20) });
  expect(JSON.stringify(all)).not.toContain(foreign.chat);
});

it("refuses foreign, missing, malformed and other people's messages alike", async () => {
  const colleague = await signInAs(fixture().portal.app, "super_admin", "demo");
  const other = await staffConnection(fixture, ["chat_management:write"], colleague);
  const id = await say("Mine");
  const refusals = new Set<string>();
  for (const [chatId, messageId] of [
    [foreign.chat, foreign.message],
    [own.chat, foreign.message],
    [randomUUID(), id],
    ["bad", id],
    [own.chat, "bad"],
  ] as const) {
    const target = { chatId, id: messageId };
    refusals.add(await refused(director, "edit_my_message", { ...target, body: "Taken" }));
    refusals.add(await refused(director, "delete_my_message", target));
  }
  refusals.add(await refused(other, "delete_my_message", { chatId: own.chat, id }));
  for (const chat of [foreign.chat, randomUUID(), "bad"])
    refusals.add(await refused(director, "mute_chat", { id: chat, duration: "8h" }));
  expect([...refusals]).toHaveLength(1);
});

it("edits then deletes a message, showing its words, and records it", async () => {
  const target = { chatId: own.chat, id: await say("Frist draft") };
  const stale = await prepare(director, "delete_my_message", target);
  expect(stale.summary).toContain("Frist draft");
  const proof = await prepare(director, "edit_my_message", { ...target, body: "First draft" });
  const receipt = await confirm(director, proof);
  expect(await confirm(director, proof)).toEqual(receipt);
  expect((await said(target.id)).body).toBe("First draft");
  const { events } = (await inspectProof(fixture().portal, proof.code))!;
  expect(events.map((event) => event.action)).toEqual(["connected_app.change_saved"]);
  expect(await confirm(director, stale)).toMatchObject({ result: { content: [{ text: STALE }] } });
  await apply(director, "delete_my_message", target);
  expect(await said(target.id)).toMatchObject({ deleted: true, body: "" });
  await refused(director, "edit_my_message", { ...target, body: "Back" });
});

it("mutes and unmutes a chat", async () => {
  const muted = async () => {
    const list = await caller(fixture().portal.app, "demo")(
      fixture().cookie,
      "GET",
      "/api/messages/chats",
    );
    return list.json().items.find((chat: { id: string }) => chat.id === own.chat).mutedUntil;
  };
  await apply(director, "mute_chat", { id: own.chat, duration: "always" });
  expect(await muted()).not.toBeNull();
  await apply(director, "mute_chat", { id: own.chat, duration: "off" });
  expect(await muted()).toBeNull();
});

it("turns emails about unread messages off and on again", async () => {
  const settings = () => read(director, "get_message_settings");
  expect(await settings()).toEqual({ emailUnread: true });
  await refused(director, "set_message_settings", { emailUnread: true });
  const stale = await prepare(director, "set_message_settings", { emailUnread: false });
  await apply(director, "set_message_settings", { emailUnread: false });
  expect(await settings()).toEqual({ emailUnread: false });
  expect(await confirm(director, stale)).toHaveProperty("result.isError", true);
  await apply(director, "set_message_settings", { emailUnread: true });
});

it("closes with the Messages page", async () => {
  const { app } = fixture().portal;
  const cookie = await signInAs(app, "super_admin", "demo");
  const { id } = (await caller(app, "demo")(cookie, "GET", "/api/auth/me")).json();
  await allow(fixture, id, "pages.messages", true);
  const send = await staffConnection(fixture, ["messages:read", "chat_management:write"], cookie);
  expect((await discoveredTools(send)).map((tool) => tool.name)).toContain("mute_chat");
  await allow(fixture, id, "pages.messages", false);
  const names = (await discoveredTools(send)).map((tool) => tool.name);
  expect(names).not.toContain("search_messages");
  expect(names).not.toContain("mute_chat");
});
