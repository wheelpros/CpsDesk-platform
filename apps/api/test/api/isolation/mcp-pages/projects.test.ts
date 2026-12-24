import { randomUUID } from "node:crypto";
import { beforeAll, expect, it } from "vitest";
import { pageToolsFixture } from "../../support/mcp/fixture";
import { apply, confirm, prepare, type Send } from "../../support/mcp/changes";
import { inspectProof } from "../../support/mcp/confirmations.repository";
import { coreRecords } from "../../support/mcp/core-records";
import { discoveredTools } from "../../support/mcp/discovery";
import { STALE, allow, refused } from "../../support/mcp/page-tools";
import { staffConnection } from "../../support/mcp/staff-reads";
import { caller, signInAs } from "../../support/people";
import { projectBody } from "../../support/project-fixtures";
import { signIn } from "../../support/test-app";

const fixture = pageToolsFixture();
type Records = Awaited<ReturnType<typeof coreRecords>>;
let director: Send;
let own: Records;
let foreign: Records;

const call = (method: "GET" | "PUT", url: string, body?: object) =>
  caller(fixture().portal.app, "demo")(fixture().cookie, method, url, body);
const project = async (id = own.project) => (await call("GET", "/api/projects/" + id)).json();
const myNote = async () => {
  const phase = await call("GET", `/api/projects/${own.project}/phases/${own.phase}`);
  return phase.json().teammates.find((mate: { id: string }) => mate.id === own.user).workNote;
};

beforeAll(async () => {
  const { portal, cookie } = fixture();
  own = await coreRecords(portal, "demo", cookie);
  foreign = await coreRecords(portal, "beta", await signIn(portal.app, "beta"));
  director = await staffConnection(fixture, ["project_details:write", "work_notes:write"]);
});

it("needs its own approval", async () => {
  const older = await staffConnection(fixture, ["projects:write", "phases:write"]);
  const names = (await discoveredTools(older)).map((tool) => tool.name);
  for (const name of ["create_project", "update_project", "set_my_phase_note"])
    expect(names).not.toContain(name);
});

it("refuses foreign, missing and malformed IDs alike", async () => {
  const refusals = new Set<string>();
  for (const id of [foreign.project, randomUUID(), "bad"]) {
    refusals.add(await refused(director, "update_project", { id, title: "Taken over" }));
    refusals.add(
      await refused(director, "set_my_phase_note", { projectId: id, id: own.phase, workNote: "x" }),
    );
  }
  for (const id of [foreign.phase, randomUUID(), "bad"])
    refusals.add(
      await refused(director, "set_my_phase_note", {
        projectId: own.project,
        id,
        workNote: "x",
      }),
    );
  for (const change of [
    { clientId: foreign.client },
    { managerId: foreign.user },
    { memberIds: [foreign.user] },
  ]) {
    refusals.add(await refused(director, "update_project", { id: own.project, ...change }));
    refusals.add(await refused(director, "create_project", projectBody(own.client, change)));
  }
  expect([...refusals]).toHaveLength(1);
});

it("creates a project once, naming its client and people in the summary", async () => {
  const input = projectBody(own.client, { title: "Spring launch", memberIds: [own.user] });
  const proof = await prepare(director, "create_project", input);
  expect(proof.summary).toContain(fixture().user.name);
  const receipt = await confirm(director, proof);
  expect(await confirm(director, proof)).toEqual(receipt);
  const { events } = (await inspectProof(fixture().portal, proof.code))!;
  expect(events.filter((event) => event.action === "project.created")).toHaveLength(1);
});

it("changes only the details given and starts again when they moved on", async () => {
  const before = await project();
  const args = { id: own.project, progress: 40 };
  const stale = await prepare(director, "update_project", args);
  expect(stale.summary).toContain(before.title);
  await apply(director, "update_project", { id: own.project, title: "Renamed" });
  expect(await confirm(director, stale)).toMatchObject({ result: { content: [{ text: STALE }] } });
  await apply(director, "update_project", args);
  expect(await project()).toMatchObject({
    title: "Renamed",
    progress: 40,
    description: before.description,
    endDate: before.endDate,
    members: before.members,
  });
  await refused(director, "update_project", { id: own.project });
  await refused(director, "update_project", { id: own.project, endDate: "2000-01-01" });
});

it("replaces the person's own phase note and nobody else's", async () => {
  const args = { projectId: own.project, id: own.phase };
  const stale = await prepare(director, "set_my_phase_note", { ...args, workNote: "Old plan" });
  await apply(director, "set_my_phase_note", { ...args, workNote: "Waiting for photos" });
  expect(await myNote()).toBe("Waiting for photos");
  expect(await confirm(director, stale)).toHaveProperty("result.isError", true);
  await refused(director, "set_my_phase_note", { ...args, workNote: "Waiting for photos" });
  await apply(director, "set_my_phase_note", { ...args, workNote: null });
  expect(await myNote()).toBeNull();
  const { portal } = fixture();
  const colleague = await signInAs(portal.app, "super_admin", "demo");
  const other = await staffConnection(fixture, ["work_notes:write"], colleague);
  await refused(other, "set_my_phase_note", { ...args, workNote: "Not mine" });
});

it("stops creating projects when the right to create them goes", async () => {
  const { portal } = fixture();
  const cookie = await signInAs(portal.app, "super_admin", "demo");
  const me = (await caller(portal.app, "demo")(cookie, "GET", "/api/auth/me")).json();
  await allow(fixture, me.id, "projects.create", true);
  await allow(fixture, me.id, "clients.view_all", true);
  try {
    const send = await staffConnection(fixture, ["project_details:write"], cookie);
    const pending = await prepare(send, "create_project", projectBody(own.client));
    await allow(fixture, me.id, "projects.create", false);
    expect(await confirm(send, pending)).toHaveProperty("result.isError", true);
    const names = (await discoveredTools(send)).map((tool) => tool.name);
    expect(names).not.toContain("create_project");
  } finally {
    await allow(fixture, me.id, "projects.create", null);
    await allow(fixture, me.id, "clients.view_all", null);
  }
});
