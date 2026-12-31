import { randomUUID } from "node:crypto";
import { beforeAll, expect, it } from "vitest";
import {
  contractDetailSchema,
  contractOutput,
  contractSignersOutput,
  contractsOutput,
  contractTextOutput,
} from "@cpsdesk/contracts";
import { contractBody, wording } from "../../support/contract-fixtures";
import { apply, confirm, prepare, type Send } from "../../support/mcp/changes";
import { discoveredTools } from "../../support/mcp/discovery";
import { pageToolsFixture } from "../../support/mcp/fixture";
import { STALE, allow, read, refused } from "../../support/mcp/page-tools";
import { staffConnection } from "../../support/mcp/staff-reads";
import { staffRecords, type Records } from "../../support/mcp/staff-records";
import { caller, signInAs } from "../../support/people";
import { replyOf } from "../../support/reply";
import { signIn } from "../../support/test-app";

const fixture = pageToolsFixture();
let director: Send;
let own: Records;
let foreign: { clientId: string; contract: string };
let colleague: { id: string; cookie: string };

const written = async (cookie: string, host: string, clientId: string, title: string) => {
  const call = caller(fixture().portal.app, host);
  const body = contractBody(clientId, { title });
  return replyOf(await call(cookie, "POST", "/api/contracts", body), contractDetailSchema, 201).id;
};
const draftNamed = (title: string) => written(fixture().cookie, "demo", own.clientId, title);
const opened = async (id: string) =>
  contractOutput.parse(await read(director, "get_contract", { id }));
const listed = async (args: object) =>
  contractsOutput.parse(await read(director, "list_contracts", args));
const signersOf = async (id: string) => {
  const side = async (name: string) =>
    contractSignersOutput.parse(await read(director, "list_contract_signers", { id, side: name }));
  return { staff: (await side("agency")).items, client: (await side("client")).items };
};

beforeAll(async () => {
  const { portal } = fixture();
  own = await staffRecords(portal, "demo");
  const beta = await signIn(portal.app, "beta");
  const { clientId } = await staffRecords(portal, "beta");
  foreign = { clientId, contract: await written(beta, "beta", clientId, "Theirs") };
  const cookie = await signInAs(portal.app, "super_admin", "demo");
  const me = await caller(portal.app, "demo")(cookie, "GET", "/api/auth/me");
  colleague = { cookie, id: me.json().id };
  director = await staffConnection(fixture, ["contracts:read", "contracts:write"]);
});

it("refuses foreign, missing and malformed contracts alike, and lists none of them", async () => {
  const id = await draftNamed("Refusals");
  const { staff, client } = await signersOf(id);
  const signers = { staffSignerId: staff[0]!.id, clientSignerId: client[0]!.id };
  const refusals = new Set<string>();
  for (const other of [foreign.contract, randomUUID(), "bad"]) {
    refusals.add(await refused(director, "update_contract", { id: other, title: "Taken" }));
    refusals.add(await refused(director, "send_contract", { id: other, ...signers }));
    refusals.add(await refused(director, "take_back_contract", { id: other }));
    refusals.add(
      await refused(director, "send_contract", { id, ...signers, clientSignerId: other }),
    );
  }
  for (const clientId of [foreign.clientId, randomUUID(), "bad"]) {
    const about = { title: "Taken", type: "project", language: "en" };
    refusals.add(await refused(director, "create_contract_draft", { clientId, ...about }));
    expect(await listed({ clientId })).toMatchObject({ total: 0, items: [] });
  }
  expect([...refusals]).toHaveLength(1);

  const missing = new Set<string>();
  for (const other of [foreign.contract, randomUUID(), "bad"]) {
    missing.add(await refused(director, "get_contract", { id: other }));
    missing.add(await refused(director, "read_contract_text", { id: other }));
    missing.add(await refused(director, "list_contract_signers", { id: other, side: "client" }));
  }
  expect([...missing]).toHaveLength(1);
  expect((await listed({ search: "Theirs" })).total).toBe(0);
});

it("writes a draft over several updates and says what is still missing", async () => {
  const id = await apply(director, "create_contract_draft", {
    clientId: own.clientId,
    title: "Spring campaign",
    type: "project",
    language: "en",
    secondParty: { registration: "12345" },
    wording: { price: "5,000 GBP" },
  });
  const draft = await opened(id);
  expect(draft).toMatchObject({ status: "draft", price: "5,000 GBP", sections: expect.any(Array) });
  expect(draft.secondParty).toMatchObject({ name: draft.client.name, registration: "12345" });
  expect(draft.missing).toEqual(expect.arrayContaining(["startsOn", "endsOn", "scopeIncluded"]));
  expect(draft.sections).not.toContain("termination");

  const dates = { startsOn: "2027-01-01", endsOn: "2027-12-31" };
  const rest = { ...wording().fields, price: "5,000 GBP" };
  await apply(director, "update_contract", { id, ...dates, wording: rest });
  const proof = await prepare(director, "update_contract", {
    id,
    wording: { price: "6,000 GBP", terminationRights: "Either side, in writing." },
    ownSections: [{ title: "Photography", text: "Two days on site." }],
  });
  expect(proof.summary).toContain("Spring campaign");
  expect(proof.summary).toContain("price");
  await confirm(director, proof);

  const done = await opened(id);
  expect(done).toMatchObject({ missing: [], price: "6,000 GBP", ...dates });
  expect(done.sections).toContain("termination");
  const text = contractTextOutput.parse(await read(director, "read_contract_text", { id }));
  expect(text.items).toContainEqual({ section: "payment", part: "price", text: "6,000 GBP" });
  expect(text.items.at(-1)).toMatchObject({ section: "own", part: "Photography" });
  await refused(director, "update_contract", { id });
});

it("sends without signing, even for the person who signs, and takes it back", async () => {
  const { portal, user, cookie } = fixture();
  const id = await draftNamed("Sent by an app");
  const { client } = await signersOf(id);
  const signers = { staffSignerId: user.id, clientSignerId: client[0]!.id };
  await portal.mailSettled();
  const before = portal.mail.sent.length;
  const proof = await prepare(director, "send_contract", { id, ...signers });
  expect(proof.summary).toContain(user.name);
  expect(proof.summary).toContain(client[0]!.name);
  await portal.mailSettled();
  expect(portal.mail.sent).toHaveLength(before);
  const stale = await prepare(director, "update_contract", { id, title: "Too late" });

  const receipt = await confirm(director, proof);
  expect(await confirm(director, proof)).toEqual(receipt);
  expect(await opened(id)).toMatchObject({
    status: "waiting",
    signedBy: [],
    signatures: [],
    reminderDays: 30,
    staffSigner: { id: user.id },
  });
  await portal.mailSettled();
  expect(portal.mail.sent).toHaveLength(before + 2);
  expect(await confirm(director, stale)).not.toHaveProperty("result.structuredContent.id");
  const url = `/api/contracts/${id}`;
  const page = await caller(portal.app, "demo")(cookie, "GET", url);
  expect(replyOf(page, contractDetailSchema).can.sign).toBe(true);

  await apply(director, "take_back_contract", { id });
  expect(await opened(id)).toMatchObject({ status: "draft" });
  await refused(director, "take_back_contract", { id });
});

it("won't send a contract with parts missing", async () => {
  const id = await apply(director, "create_contract_draft", {
    clientId: own.clientId,
    title: "Half written",
    type: "service",
    language: "ar",
  });
  const { staff, client } = await signersOf(id);
  const signers = { staffSignerId: staff[0]!.id, clientSignerId: client[0]!.id };
  await refused(director, "send_contract", { id, ...signers });
});

it("asks for a new summary when the contract changed after the first one", async () => {
  const id = await draftNamed("Changed meanwhile");
  const first = await prepare(director, "update_contract", { id, title: "From the app" });
  await apply(director, "update_contract", { id, title: "From elsewhere" });
  expect(await confirm(director, first)).toMatchObject({ result: { content: [{ text: STALE }] } });
  expect((await opened(id)).title).toBe("From elsewhere");
});

it("lets people without the right to write contracts only read", async () => {
  await allow(fixture, colleague.id, "pages.files", true);
  await allow(fixture, colleague.id, "contracts.create", true);
  const areas = ["contracts:read", "contracts:write"] as const;
  const send = await staffConnection(fixture, [...areas], colleague.cookie);
  const args = { clientId: own.clientId, title: "Mine", type: "project", language: "en" };
  const pending = await prepare(send, "create_contract_draft", args);
  await allow(fixture, colleague.id, "contracts.create", false);
  expect(await confirm(send, pending)).not.toHaveProperty("result.structuredContent.id");
  const names = async () => (await discoveredTools(send)).map((tool) => tool.name);
  expect(await names()).toEqual(expect.arrayContaining(["list_contracts", "read_contract_text"]));
  for (const name of ["create_contract_draft", "send_contract", "list_contract_signers"])
    expect(await names()).not.toContain(name);
  await allow(fixture, colleague.id, "pages.files", false);
  expect(await names()).not.toContain("list_contracts");
});
