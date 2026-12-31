import { randomUUID } from "node:crypto";
import { beforeAll, expect, it } from "vitest";
import {
  contractDetailSchema,
  contractSignersSchema,
  contractTextOutput,
  myContractOutput,
  myContractsOutput,
} from "@cpsdesk/contracts";
import { contractBody } from "../../support/contract-fixtures";
import type { Send } from "../../support/mcp/changes";
import { clientFixture, data } from "../../support/mcp/client-accounts";
import { discoveredTools } from "../../support/mcp/discovery";
import { refused } from "../../support/mcp/page-tools";
import { caller } from "../../support/people";
import { replyOf } from "../../support/reply";
import { signIn } from "../../support/test-app";

const fixture = clientFixture({ pageTools: true });
let owner: Send;

const staff = async (method: "GET" | "POST", path: string, body?: object) =>
  fixture().call(fixture().cookie, method, `/api/contracts${path}`, body);

const written = async (title: string) => {
  const body = contractBody(fixture().clientId, { title });
  return replyOf(await staff("POST", "", body), contractDetailSchema, 201);
};
const sent = async (title: string) => {
  const { id, version } = await written(title);
  const signers = replyOf(await staff("GET", `/${id}/signers`), contractSignersSchema);
  const input = {
    version,
    staffSignerId: signers.staff[0]!.id,
    clientSignerId: signers.client[0]!.id,
    message: null,
    reminderDays: null,
    jobTitle: "Director",
  };
  return replyOf(await staff("POST", `/${id}/send`, input), contractDetailSchema).id;
};
const foreignContract = async () => {
  const { app } = fixture().portal;
  const call = caller(app, "beta");
  const cookie = await signIn(app, "beta");
  const clientId = (await call(cookie, "GET", "/api/clients")).json().items[0].id;
  const made = await call(cookie, "POST", "/api/contracts", contractBody(clientId));
  return replyOf(made, contractDetailSchema, 201).id;
};

beforeAll(async () => {
  owner = (await fixture().connect()).send;
});

it("reads what was sent to the company, without telling the team it was opened", async () => {
  const id = await sent("For your signature");
  const list = myContractsOutput.parse(
    await data(owner, "list_my_contracts", { search: "For your signature" }),
  );
  expect(list).toMatchObject({ total: 1, items: [{ id, toSign: true, status: "waiting" }] });
  const contract = myContractOutput.parse(await data(owner, "get_my_contract", { id }));
  expect(contract).toMatchObject({ id, signer: expect.any(String), file: null });
  const text = contractTextOutput.parse(await data(owner, "read_my_contract_text", { id }));
  expect(text.items).toContainEqual({ section: "payment", part: "price", text: "About price" });
  const { history } = replyOf(await staff("GET", `/${id}`), contractDetailSchema);
  expect(history.map((event) => event.kind)).not.toContain("opened");
});

it("refuses drafts, other agencies' and malformed contracts alike", async () => {
  const draft = await written("Not sent yet");
  const refusals = new Set<string>();
  for (const id of [draft.id, await foreignContract(), randomUUID(), "bad"]) {
    refusals.add(await refused(owner, "get_my_contract", { id }));
    refusals.add(await refused(owner, "read_my_contract_text", { id }));
  }
  expect([...refusals]).toHaveLength(1);
  const { total } = myContractsOutput.parse(
    await data(owner, "list_my_contracts", { search: "Not sent yet" }),
  );
  expect(total).toBe(0);
});

it("offers no way to sign or answer a contract", async () => {
  const names = (await discoveredTools(owner)).map((tool) => tool.name);
  expect(names.filter((name) => name.includes("contract"))).toEqual([
    "list_my_contracts",
    "get_my_contract",
    "read_my_contract_text",
  ]);
});
