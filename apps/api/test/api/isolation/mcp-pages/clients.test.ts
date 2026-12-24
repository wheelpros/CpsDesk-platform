import { randomUUID } from "node:crypto";
import { beforeAll, expect, it } from "vitest";
import { SHARED_SCOPES, WRITE_SCOPES, clientChanges, type ChangeName } from "@cpsdesk/contracts";
import { pageToolsFixture } from "../../support/mcp/fixture";
import { apply, confirm, prepare, type Send } from "../../support/mcp/changes";
import { inspectProof } from "../../support/mcp/confirmations.repository";
import { discoveredTools } from "../../support/mcp/discovery";
import { STALE, allow, read, refused } from "../../support/mcp/page-tools";
import { staffConnection } from "../../support/mcp/staff-reads";
import { caller, signInAs, type DemoPerson } from "../../support/people";
import { hostOf, originOf, signIn } from "../../support/test-app";

const fixture = pageToolsFixture();
const NAMES = Object.keys(clientChanges) as ChangeName[];
let director: Send;
let clientId: string;
let foreignClient: string;

const call = (method: "GET" | "POST" | "DELETE", url: string, body?: object) =>
  caller(fixture().portal.app, "demo")(fixture().cookie, method, url, body);
const profile = async (id = clientId) => (await call("GET", "/api/clients/" + id)).json();
const queue = async (send: Send, name: string) =>
  (await read(send, "list_sign_up_requests", { search: name })) as { items: { id: string }[] };

async function idOf(person: DemoPerson) {
  const cookie = await signInAs(fixture().portal.app, person, "demo");
  const me = await caller(fixture().portal.app, "demo")(cookie, "GET", "/api/auth/me");
  return { cookie, id: me.json().id as string };
}

async function signUp(company: string, host = "demo") {
  const reply = await fixture().portal.app.inject({
    method: "POST",
    url: "/api/sign-up",
    headers: { host: hostOf(host), origin: originOf(host) },
    payload: {
      name: "Rana Adel",
      email: randomUUID() + "@example.test",
      company,
      locale: "en",
    },
  });
  expect(reply.statusCode, reply.body).toBeLessThan(300);
}

beforeAll(async () => {
  const { portal } = fixture();
  director = await staffConnection(fixture, ["clients:write", "sign_ups:read"]);
  const companies = (await call("GET", "/api/clients")).json().items;
  clientId = companies.find((c: { name: string }) => c.name === "Northwind Trading").id;
  const beta = await signIn(portal.app, "beta");
  foreignClient = (await caller(portal.app, "beta")(beta, "GET", "/api/clients")).json().items[0]
    .id;
});

it("needs its own approval, even for someone who may already make other changes", async () => {
  const others = await staffConnection(fixture, [...WRITE_SCOPES, ...SHARED_SCOPES]);
  const names = (await discoveredTools(others)).map((tool) => tool.name);
  for (const name of [...NAMES, "list_sign_up_requests"]) expect(names).not.toContain(name);
});

it("refuses foreign, missing and malformed IDs alike and changes nothing", async () => {
  const { id: staff } = await idOf("admin");
  const refusals = new Set<string>();
  for (const id of [foreignClient, randomUUID(), "bad"]) {
    for (const [name, args] of [
      ["update_client", { phone: "123456" }],
      ["assign_client_staff", { userId: staff }],
      ["remove_client_staff", { userId: staff }],
      ["remove_client_person", { personId: staff }],
      ["approve_sign_up_request", {}],
      ["reject_sign_up_request", {}],
    ] as const)
      refusals.add(await refused(director, name, { id, ...args }));
    refusals.add(await refused(director, "assign_client_staff", { id: clientId, userId: id }));
    refusals.add(await refused(director, "remove_client_person", { id: clientId, personId: id }));
  }
  expect(refusals.size).toBe(1);
  expect([...refusals][0]).toContain("Not found or no longer available.");
});

it("adds a client once, emails its owner after the change, and refuses a used address", async () => {
  const { portal } = fixture();
  const ownerEmail = randomUUID() + "@example.test";
  const input = { company: "Blue Harbour", ownerName: "Salma Nabil", ownerEmail };
  const letters = () => portal.mail.sent.filter((mail) => mail.to === ownerEmail);
  const proof = await prepare(director, "create_client", input);
  expect(proof.summary).toContain("Blue Harbour");
  expect(letters()).toHaveLength(0);
  const receipt = await confirm(director, proof);
  expect(await confirm(director, proof)).toEqual(receipt);
  expect(letters()).toHaveLength(1);
  const found = (await call("GET", "/api/clients?search=Blue Harbour")).json();
  expect(found.items).toMatchObject([{ ownerEmail }]);
  expect(await refused(director, "create_client", input)).toContain("Not found");
  const { events } = (await inspectProof(portal, proof.code))!;
  expect(events.map((event) => event.action)).toEqual(["client.invited"]);
});

it("changes only the details given and starts again when they moved on", async () => {
  const before = await profile();
  const stale = await prepare(director, "update_client", { id: clientId, phone: "+44 20 5550 1" });
  expect(stale.summary).toContain("Northwind Trading");
  await apply(director, "update_client", { id: clientId, description: "Sells sofas" });
  expect(await confirm(director, stale)).toMatchObject({ result: { content: [{ text: STALE }] } });
  await apply(director, "update_client", { id: clientId, website: "northwind.test" });
  expect(await profile()).toMatchObject({
    name: before.name,
    phone: before.phone,
    website: "https://northwind.test",
    description: "Sells sofas",
  });
  await refused(director, "update_client", { id: clientId });
});

it("puts staff on a client's team, names who is replaced, and takes them off", async () => {
  const { id: manager } = await idOf("account_manager");
  const { id: admin } = await idOf("admin");
  const team = async () =>
    JSON.stringify(
      (await call("GET", `/api/clients/${clientId}/staff`))
        .json()
        .columns.map((c: { members: object }) => c.members),
    );
  for (const userId of [manager, admin])
    await call("DELETE", `/api/clients/${clientId}/staff/${userId}`);
  await apply(director, "assign_client_staff", { id: clientId, userId: manager });
  expect(await team()).toContain(manager);
  await refused(director, "assign_client_staff", { id: clientId, userId: manager });
  await apply(director, "assign_client_staff", { id: clientId, userId: admin });
  const proof = await prepare(director, "remove_client_staff", { id: clientId, userId: admin });
  await call("DELETE", `/api/clients/${clientId}/staff/${admin}`);
  expect(await confirm(director, proof)).toHaveProperty("result.isError", true);
  await apply(director, "remove_client_staff", { id: clientId, userId: manager });
  expect(await team()).not.toContain(manager);
});

it("removes a person but never the owner", async () => {
  const created = await call("POST", "/api/clients", {
    company: "Two People",
    ownerName: "Owner",
    ownerEmail: randomUUID() + "@example.test",
  });
  const { id } = created.json();
  const { owner } = await profile(id);
  await refused(director, "remove_client_person", { id, personId: owner.id });
  const { people } = await profile();
  const teammate = people.find((person: { isOwner: boolean }) => !person.isOwner);
  expect(teammate).toBeDefined();
  const args = { id: clientId, personId: teammate.id };
  const proof = await prepare(director, "remove_client_person", args);
  expect(proof.summary).toContain(teammate.name);
  expect(await confirm(director, proof)).toHaveProperty("result.structuredContent.id", clientId);
  expect(JSON.stringify((await profile()).people)).not.toContain(teammate.id);
});

it("reads, approves and rejects sign-up requests of this agency only", async () => {
  await signUp("Elsewhere", "beta");
  expect((await queue(director, "Elsewhere")).items).toEqual([]);
  await signUp("Sunrise Foods");
  await signUp("Spam Company");
  const [wanted] = (await queue(director, "Sunrise")).items;
  const [spam] = (await queue(director, "Spam")).items;
  expect(await read(director, "get_sign_up_request", { id: wanted!.id })).toMatchObject({
    company: "Sunrise Foods",
    companyTaken: false,
  });
  const client = await apply(director, "approve_sign_up_request", { id: wanted!.id });
  expect(await profile(client)).toMatchObject({ name: "Sunrise Foods" });
  const proof = await prepare(director, "reject_sign_up_request", { id: spam!.id });
  await call("POST", `/api/clients/sign-ups/${spam!.id}/reject`);
  expect(await confirm(director, proof)).toHaveProperty("result.isError", true);
  await refused(director, "get_sign_up_request", { id: spam!.id });
});

it("lists only what the person's permissions allow, and never what they gained later", async () => {
  const { cookie, id } = await idOf("super_admin");
  const connect = () => staffConnection(fixture, ["clients:write"], cookie);
  const listed = async (send: Send) =>
    (await discoveredTools(send))
      .map((tool) => tool.name)
      .filter((name) => NAMES.includes(name as ChangeName));
  const old = await connect();
  const team = ["assign_client_staff", "remove_client_staff"];
  expect((await listed(old)).sort()).toEqual(team);
  await allow(fixture, id, "clients.approve", true);
  try {
    expect((await listed(old)).sort()).toEqual(team);
    const fresh = await connect();
    expect(await listed(fresh)).toContain("create_client");
    const input = { company: "Late", ownerName: "Late", ownerEmail: "late@example.test" };
    const pending = await prepare(fresh, "create_client", input);
    await allow(fixture, id, "clients.approve", null);
    expect(await confirm(fresh, pending)).toHaveProperty("result.isError", true);
  } finally {
    await allow(fixture, id, "clients.approve", null);
  }
});
