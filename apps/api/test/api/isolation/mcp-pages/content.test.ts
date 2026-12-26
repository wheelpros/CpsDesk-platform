import { randomUUID } from "node:crypto";
import { beforeAll, expect, it } from "vitest";
import { pageToolsFixture } from "../../support/mcp/fixture";
import { apply, confirm, prepare, type Send } from "../../support/mcp/changes";
import { discoveredTools } from "../../support/mcp/discovery";
import { STALE, allow, refused } from "../../support/mcp/page-tools";
import { staffConnection } from "../../support/mcp/staff-reads";
import { staffRecords, type Records } from "../../support/mcp/staff-records";
import { caller, signInAs } from "../../support/people";

const fixture = pageToolsFixture();
const TIME = { date: "2099-05-01", time: "14:30" };
let director: Send;
let own: Records;
let foreign: Records;
let teammate: { id: string; cookie: string };

const call = (method: "GET" | "PUT" | "POST", url: string, body?: object) =>
  caller(fixture().portal.app, "demo")(fixture().cookie, method, url, body);
const open = async (id: string) => (await call("GET", "/api/content/" + id)).json();
const newPost = async (fields: object = {}) => {
  const body = {
    title: "Behind the scenes",
    clientId: own.clientId,
    platform: "Instagram",
    type: "videos",
    shape: "story",
    caption: "Launch",
    link: null,
    priority: "high",
    dueDate: null,
    notes: "For the team",
    date: null,
    time: null,
    publishNow: false,
    teammates: [{ userId: teammate.id, status: "in_progress", assignmentNote: "Edit it" }],
  };
  const reply = await call("POST", "/api/content", { ...body, ...fields });
  expect(reply.statusCode, reply.body).toBeLessThan(300);
  return reply.json().id as string;
};

beforeAll(async () => {
  const { portal } = fixture();
  own = await staffRecords(portal, "demo");
  foreign = await staffRecords(portal, "beta");
  const cookie = await signInAs(portal.app, "admin", "demo");
  const me = await caller(portal.app, "demo")(cookie, "GET", "/api/auth/me");
  teammate = { cookie, id: me.json().id };
  await call("POST", `/api/clients/${own.clientId}/staff`, { userId: teammate.id });
  director = await staffConnection(fixture, ["content_management:write", "work_notes:write"]);
});

it("needs its own approval, even for someone who may already publish", async () => {
  const older = await staffConnection(fixture, ["content:write", "publishing:write"]);
  const names = (await discoveredTools(older)).map((tool) => tool.name);
  for (const name of ["schedule_post", "update_published_post", "ask_post_approval"])
    expect(names).not.toContain(name);
});

it("refuses foreign, missing and malformed IDs alike", async () => {
  const refusals = new Set<string>();
  for (const id of [foreign.post, randomUUID(), "bad"]) {
    refusals.add(await refused(director, "schedule_post", { id, ...TIME }));
    refusals.add(await refused(director, "update_published_post", { id, title: "Mine" }));
    refusals.add(await refused(director, "ask_post_approval", { id, note: null, memberId: null }));
    refusals.add(await refused(director, "withdraw_post_approval", { id }));
    refusals.add(await refused(director, "set_my_post_note", { id, workNote: "x" }));
  }
  const id = await newPost();
  const memberId = foreign.memberId;
  refusals.add(await refused(director, "ask_post_approval", { id, note: null, memberId }));
  expect([...refusals]).toHaveLength(1);
});

it("schedules a draft, moves it, and leaves everything else as it was", async () => {
  const id = await newPost();
  const before = await open(id);
  await apply(director, "schedule_post", { id, ...TIME });
  const moved = { id, date: "2099-06-01", time: "09:00" };
  const proof = await prepare(director, "schedule_post", moved);
  expect(proof.summary).toContain(TIME.date);
  await confirm(director, proof);
  const after = await open(id);
  expect(after).toMatchObject({ stage: "scheduled", date: moved.date, time: moved.time });
  for (const field of ["title", "caption", "notes", "teammates", "client"])
    expect(after[field], field).toEqual(before[field]);
  await refused(director, "schedule_post", moved);
  await refused(director, "schedule_post", { id: await newPost({ publishNow: true }), ...TIME });
});

it("edits a published post only, keeping its date, and starts again when it moved on", async () => {
  await refused(director, "update_published_post", { id: await newPost(), title: "No" });
  const id = await newPost(TIME);
  const stale = await prepare(director, "update_published_post", { id, caption: "Old" });
  await apply(director, "update_published_post", { id, title: "New title" });
  expect(await confirm(director, stale)).toMatchObject({ result: { content: [{ text: STALE }] } });
  expect(await open(id)).toMatchObject({ ...TIME, title: "New title", stage: "scheduled" });
  const live = await newPost({ publishNow: true });
  await apply(director, "update_published_post", { id: live, notes: null });
  expect(await open(live)).toMatchObject({ stage: "live", date: null, notes: null });
});

it("schedules a draft at the very time it was planned for", async () => {
  const id = await newPost({ ...TIME, keepDraft: true });
  expect(await open(id)).toMatchObject({ ...TIME, published: false });
  await apply(director, "schedule_post", { id, ...TIME });
  expect(await open(id)).toMatchObject({ ...TIME, stage: "scheduled" });
});

it("never turns a published post back into a draft", async () => {
  const id = await newPost(TIME);
  await refused(director, "update_published_post", { id, title: "New", keepDraft: true });
  await refused(director, "update_published_post", { id, title: "New", saveKey: randomUUID() });
  expect(await open(id)).toMatchObject({ title: "Behind the scenes", stage: "scheduled" });
});

it("keeps a post with its client once they were asked, before anything is confirmed", async () => {
  const id = await newPost(TIME);
  await apply(director, "ask_post_approval", { id, note: null, memberId: null });
  await refused(director, "update_published_post", { id, clientId: null });
  await apply(director, "update_published_post", { id, clientId: own.clientId, title: "Same" });
  expect(await open(id)).toMatchObject({ title: "Same", client: { id: own.clientId } });
});

it("asks a named client person for approval and takes it back", async () => {
  const id = await newPost();
  const ask = { id, note: "Is this right?", memberId: own.memberId };
  const proof = await prepare(director, "ask_post_approval", ask);
  expect(proof.summary).toContain("asked");
  await confirm(director, proof);
  expect((await open(id)).approval).toBe("pending");
  await refused(director, "ask_post_approval", ask);
  const withdrawal = await prepare(director, "withdraw_post_approval", { id });
  await apply(director, "withdraw_post_approval", { id });
  expect(await confirm(director, withdrawal)).toHaveProperty("result.isError", true);
  expect((await open(id)).approval).toBeNull();
});

it("replaces the person's own post note", async () => {
  const id = await newPost({ publishNow: true });
  const send = await staffConnection(fixture, ["work_notes:write"], teammate.cookie);
  await apply(send, "set_my_post_note", { id, workNote: "Cutting the video" });
  const mine = (await open(id)).teammates[0];
  expect(mine).toMatchObject({ workNote: "Cutting the video", status: "in_progress" });
  await refused(send, "set_my_post_note", { id, workNote: "Cutting the video" });
  await refused(director, "set_my_post_note", { id, workNote: "Not on it" });
});

it("closes the publishing tools with the right to publish", async () => {
  const { portal } = fixture();
  const cookie = await signInAs(portal.app, "super_admin", "demo");
  const me = (await caller(portal.app, "demo")(cookie, "GET", "/api/auth/me")).json();
  for (const key of ["content.publish", "content.view_all", "content.ask_approval"])
    await allow(fixture, me.id, key, true);
  await allow(fixture, me.id, "clients.view_all", true);
  const send = await staffConnection(fixture, ["content_management:write"], cookie);
  const pending = await prepare(send, "schedule_post", { id: await newPost(), ...TIME });
  await allow(fixture, me.id, "content.publish", false);
  expect(await confirm(send, pending)).toHaveProperty("result.isError", true);
  const names = (await discoveredTools(send)).map((tool) => tool.name);
  expect(names).toContain("ask_post_approval");
  expect(names).not.toContain("schedule_post");
  expect(names).not.toContain("update_published_post");
});
