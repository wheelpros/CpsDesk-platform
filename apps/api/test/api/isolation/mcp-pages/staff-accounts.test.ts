import { randomUUID } from "node:crypto";
import { beforeAll, expect, it } from "vitest";
import { staffWorkOutput } from "@cpsdesk/contracts";
import { apply, confirm, prepare, type Send } from "../../support/mcp/changes";
import { discoveredTools } from "../../support/mcp/discovery";
import { pageToolsFixture } from "../../support/mcp/fixture";
import { STALE, allow, read, refused } from "../../support/mcp/page-tools";
import { staffConnection } from "../../support/mcp/staff-reads";
import { caller, signInAs } from "../../support/people";
import { projectBody } from "../../support/project-fixtures";
import { signIn } from "../../support/test-app";

const fixture = pageToolsFixture();
let director: Send;
let foreign: string;
/** Two people who have signed in; the first manages a project. */
let leaver: string;
let successor: string;

const portal = (cookie = fixture().cookie, host = "demo") =>
  caller(fixture().portal.app, host).bind(null, cookie);
const address = () => randomUUID() + "@example.test";
const invite = async (name = "New Person") => {
  const email = address();
  const body = { name, email, role: "admin", departmentId: null, reportsToId: null };
  const reply = await portal()("POST", "/api/settings/staff", body);
  expect(reply.statusCode, reply.body).toBe(201);
  return { email, id: reply.json().id as string };
};
const person = async (search: string) =>
  (await portal()("GET", "/api/settings/staff?search=" + encodeURIComponent(search))).json()
    .items[0];
const idOf = async (role: "admin" | "super_admin") => {
  const cookie = await signInAs(fixture().portal.app, role, "demo");
  return (await portal(cookie)("GET", "/api/auth/me")).json().id as string;
};
const managedBy = async (managerId: string, title: string) => {
  const clientId = (await portal()("GET", "/api/clients")).json().items[0].id;
  const reply = await portal()(
    "POST",
    "/api/projects",
    projectBody(clientId, { managerId, title }),
  );
  expect(reply.statusCode, reply.body).toBeLessThan(300);
  return reply.json().id as string;
};
const project = async (id: string) => (await portal()("GET", "/api/projects/" + id)).json();
const letters = (email: string) =>
  fixture().portal.mail.sent.filter((mail) => mail.to === email).length;

beforeAll(async () => {
  const { portal: app } = fixture();
  const beta = portal(await signIn(app.app, "beta"), "beta");
  foreign = (await beta("GET", "/api/settings/staff")).json().items[0].id;
  leaver = await idOf("super_admin");
  successor = await idOf("admin");
  for (const id of [leaver, successor]) {
    await allow(fixture, id, "pages.projects", true);
    await allow(fixture, id, "projects.be_manager", true);
  }
  director = await staffConnection(fixture, ["staff:write"]);
});

it("comes with the right to manage staff, and not with the staff list", async () => {
  const names = (await discoveredTools(director)).map((tool) => tool.name);
  expect(names).toEqual(expect.arrayContaining(["get_staff_work", "change_staff_email"]));
  const list = await staffConnection(fixture, ["staff:read"]);
  const reading = (await discoveredTools(list)).map((tool) => tool.name);
  for (const name of ["get_staff_work", "change_staff_email", "cancel_staff_invitation"])
    expect(reading).not.toContain(name);
});

it("refuses foreign, missing and malformed IDs alike", async () => {
  const reads = new Set<string>();
  const refusals = new Set<string>();
  const { id: invited } = await invite();
  for (const id of [foreign, randomUUID(), "bad"]) {
    reads.add(await refused(director, "get_staff_work", { id }));
    reads.add(await refused(director, "get_staff_work", { id: leaver, handOverToId: id }));
    refusals.add(await refused(director, "change_staff_email", { id, email: address() }));
    refusals.add(await refused(director, "withdraw_staff_email_change", { id }));
    refusals.add(await refused(director, "cancel_staff_invitation", { id }));
    const change = { id: leaver, active: false, handOverToId: id };
    refusals.add(await refused(director, "set_staff_active", change));
  }
  // Nobody takes over from themself, and work isn't handed to someone who may never join.
  for (const handOverToId of [leaver, invited])
    reads.add(await refused(director, "get_staff_work", { id: leaver, handOverToId }));
  expect([...reads]).toHaveLength(1);
  expect([...refusals]).toHaveLength(1);
});

it("shows what someone holds, and hands it over when they are deactivated", async () => {
  const made = await managedBy(leaver, "Handed over");
  const work = staffWorkOutput.parse(
    await read(director, "get_staff_work", { id: leaver, handOverToId: successor }),
  );
  const held = work.areas.find(({ area }) => area === "projects")!;
  expect(held.items).toContainEqual(expect.objectContaining({ title: "Handed over", moves: true }));
  expect(work.successors.items.map(({ id }) => id)).toContain(successor);

  const args = { id: leaver, active: false, handOverToId: successor };
  const proof = await prepare(director, "set_staff_active", args);
  expect(proof.summary).toContain((await project(made)).manager.name);
  expect(proof.summary).toMatch(/hand over to id = "[^"]+" \("/);
  expect(proof.summary).toContain(`moving = ${held.moving}`);
  await confirm(director, proof);
  expect((await project(made)).manager.id).toBe(successor);
  await refused(director, "set_staff_active", { ...args, active: true });
  await apply(director, "set_staff_active", { id: leaver, active: true });
});

it("says what stays in someone's name, and asks again once that changes", async () => {
  await managedBy(leaver, "Left behind");
  const proof = await prepare(director, "set_staff_active", { id: leaver, active: false });
  expect(proof.summary).toMatch(/projects =\s+held = 1\s+moving = 0/);
  await managedBy(leaver, "One more");
  expect(await confirm(director, proof)).toMatchObject({ result: { content: [{ text: STALE }] } });
});

it("sends an invited person their link at the corrected address", async () => {
  const { id, email } = await invite("Typo Person");
  const next = address();
  await refused(director, "change_staff_email", { id, email: (await invite()).email });
  await refused(director, "change_staff_email", { id, email });
  const proof = await prepare(director, "change_staff_email", { id, email: next });
  expect(proof.summary).toContain("Typo Person");
  expect(proof.summary).toContain(email);
  expect(letters(next)).toBe(0);
  await confirm(director, proof);
  expect(letters(next)).toBe(1);
  expect(await person(next)).toMatchObject({ id, email: next });
});

it("waits for someone who joined to confirm their new address, and can take it back", async () => {
  const before = (await portal()("GET", "/api/settings/staff?status=active")).json().items;
  const { email } = before.find((one: { id: string }) => one.id === successor);
  const next = address();
  await refused(director, "withdraw_staff_email_change", { id: successor });
  await apply(director, "change_staff_email", { id: successor, email: next });
  expect(await person(email)).toMatchObject({ id: successor, email, pendingEmail: next });
  const proof = await prepare(director, "withdraw_staff_email_change", { id: successor });
  expect(proof.summary).toContain(next);
  await confirm(director, proof);
  expect(await person(email)).toMatchObject({ email, pendingEmail: null });
});

it("takes back an invitation, but never an account someone uses", async () => {
  const { id, email } = await invite("Not Joining");
  const proof = await prepare(director, "cancel_staff_invitation", { id });
  expect(proof.summary).toContain(email);
  const receipt = await confirm(director, proof);
  expect(await confirm(director, proof)).toEqual(receipt);
  expect(await person(email)).toBeUndefined();
  await refused(director, "cancel_staff_invitation", { id: successor });
});
