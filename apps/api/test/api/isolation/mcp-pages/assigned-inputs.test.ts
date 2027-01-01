import { randomUUID } from "node:crypto";
import { beforeAll, expect, it } from "vitest";
import { myPhaseInputsOutput, myPostInputsOutput } from "@cpsdesk/contracts";
import { apply, confirm, prepare, type Send } from "../../support/mcp/changes";
import { discoveredTools } from "../../support/mcp/discovery";
import { pageToolsFixture } from "../../support/mcp/fixture";
import { STALE, read, refused } from "../../support/mcp/page-tools";
import { staffConnection } from "../../support/mcp/staff-reads";
import { staffRecords, type Records } from "../../support/mcp/staff-records";
import { caller, signInAs } from "../../support/people";
import { projectBody } from "../../support/project-fixtures";

const fixture = pageToolsFixture();
const SITE = "https://northwind.example/launch";
let teammate: { id: string; cookie: string };
let send: Send;
let director: Send;
let own: Records;
let foreign: Records;
let projectId: string;

const call = (method: "GET" | "POST", url: string, body?: object) =>
  caller(fixture().portal.app, "demo")(fixture().cookie, method, "/api/" + url, body);
const made = async (url: string, body: object) => {
  const reply = await call("POST", url, body);
  expect(reply.statusCode, reply.body).toBeLessThan(300);
  return reply.json().id as string;
};
const shared = { link: null, priority: "low", dueDate: null, notes: null, date: null, time: null };
const newPost = (inputs: string[], fields: object = {}) =>
  made("content", {
    ...shared,
    title: "Behind the scenes",
    clientId: own.clientId,
    platform: "Instagram",
    type: "videos",
    shape: "story",
    caption: "",
    publishNow: false,
    teammates: [{ userId: teammate.id, inputs, assignmentNote: "Keep it short" }],
    ...fields,
  });
const newPhase = (inputs: string[], fields: object = {}) =>
  made(`projects/${projectId}/phases`, {
    ...shared,
    title: "Homepage",
    description: "",
    publishNow: false,
    teammates: [{ userId: teammate.id, inputs }],
    ...fields,
  });
const post = async (id: string) => (await call("GET", "content/" + id)).json();
const phase = async (id: string) =>
  (await call("GET", `projects/${projectId}/phases/${id}`)).json();

beforeAll(async () => {
  const { portal } = fixture();
  own = await staffRecords(portal, "demo");
  foreign = await staffRecords(portal, "beta");
  const cookie = await signInAs(portal.app, "admin", "demo");
  const me = await caller(portal.app, "demo")(cookie, "GET", "/api/auth/me");
  teammate = { cookie, id: me.json().id };
  await call("POST", `clients/${own.clientId}/staff`, { userId: teammate.id });
  projectId = await made("projects", projectBody(own.clientId, { memberIds: [teammate.id] }));
  send = await staffConnection(fixture, ["assigned_inputs:write"], cookie);
  director = await staffConnection(fixture, ["assigned_inputs:write"]);
});

it("needs its own approval, apart from notes and statuses", async () => {
  const older = await staffConnection(fixture, ["work_notes:write", "content:write"]);
  const names = (await discoveredTools(older)).map((tool) => tool.name);
  for (const name of ["get_my_post_inputs", "fill_my_post_inputs", "fill_my_phase_inputs"])
    expect(names).not.toContain(name);
});

it("refuses foreign, missing and malformed IDs alike, and work that is a colleague's", async () => {
  const mine = await newPhase(["description"]);
  const reads = new Set<string>();
  const refusals = new Set<string>();
  for (const id of [foreign.post, randomUUID(), "bad"]) {
    reads.add(await refused(send, "get_my_post_inputs", { id }));
    refusals.add(await refused(send, "fill_my_post_inputs", { id, caption: "Mine" }));
  }
  for (const ids of [
    { projectId: foreign.project, id: foreign.phase },
    { projectId, id: randomUUID() },
    { projectId, id: "bad" },
    { projectId: "bad", id: mine },
  ]) {
    reads.add(await refused(send, "get_my_phase_inputs", ids));
    refusals.add(await refused(send, "fill_my_phase_inputs", { ...ids, description: "Mine" }));
  }
  const theirs = await newPost(["caption"]);
  reads.add(await refused(director, "get_my_post_inputs", { id: theirs }));
  refusals.add(await refused(director, "fill_my_post_inputs", { id: theirs, caption: "Mine" }));
  expect([...reads]).toHaveLength(1);
  expect([...refusals]).toHaveLength(1);
});

it("fills in a post's caption and link, and nothing else of the person's part", async () => {
  const id = await newPost(["caption", "link", "image"]);
  expect(myPostInputsOutput.parse(await read(send, "get_my_post_inputs", { id }))).toMatchObject({
    given: ["caption", "link", "image"],
    missing: ["caption", "link", "image"],
    assignmentNote: "Keep it short",
    inputLock: null,
  });
  const before = (await post(id)).teammates[0];
  const first = await prepare(send, "fill_my_post_inputs", { id, caption: "<p>Hello</p>" });
  expect(first.summary).toContain("Behind the scenes");
  await confirm(send, first);
  const proof = await prepare(send, "fill_my_post_inputs", {
    id,
    caption: "<p>Hello again</p><script>x()</script>",
    link: SITE,
  });
  expect(proof.summary).toMatch(/replaces =\s+1\. "caption"$/m);
  await confirm(send, proof);
  const after = await post(id);
  expect(after).toMatchObject({ caption: "<p>Hello again</p>", link: SITE });
  expect(after.teammates[0]).toMatchObject({ status: before.status, workNote: before.workNote });
  expect(await read(send, "get_my_post_inputs", { id })).toMatchObject({ missing: ["image"] });
  await refused(send, "fill_my_post_inputs", { id, link: SITE });
});

it("fills in a phase's description and link", async () => {
  const id = await newPhase(["description", "link"]);
  const ids = { projectId, id };
  await apply(send, "fill_my_phase_inputs", { ...ids, description: "<p>First version</p>" });
  await apply(send, "fill_my_phase_inputs", { ...ids, link: SITE });
  expect(await phase(id)).toMatchObject({ description: "<p>First version</p>", link: SITE });
  const mine = myPhaseInputsOutput.parse(await read(send, "get_my_phase_inputs", ids));
  expect(mine).toMatchObject({ given: ["description", "link"], missing: [] });
});

it("keeps to what was given, and stops once someone else wrote there", async () => {
  const id = await newPost(["caption"]);
  await refused(send, "fill_my_post_inputs", { id, link: SITE });
  await refused(send, "fill_my_post_inputs", { id, caption: "Hello", link: SITE });
  await refused(send, "fill_my_post_inputs", { id });
  const stale = await prepare(send, "fill_my_post_inputs", { id, caption: "From the chat" });
  await apply(send, "fill_my_post_inputs", { id, caption: "Written first" });
  expect(await confirm(send, stale)).toMatchObject({ result: { content: [{ text: STALE }] } });
  expect((await post(id)).caption).toContain("Written first");
});

it("closes the inputs while the client reviews the post", async () => {
  const id = await newPost(["caption"], { caption: "For review" });
  const pending = await prepare(send, "fill_my_post_inputs", { id, caption: "Too late" });
  const asked = await call("POST", `content/${id}/approval`, { note: null, memberId: null });
  expect(asked.statusCode, asked.body).toBeLessThan(300);
  expect(await confirm(send, pending)).toHaveProperty("result.isError", true);
  await refused(send, "fill_my_post_inputs", { id, caption: "Too late" });
  expect(await read(send, "get_my_post_inputs", { id })).toMatchObject({
    inputLock: "review",
    missing: [],
  });
});
