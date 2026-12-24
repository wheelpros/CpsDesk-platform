import { randomUUID } from "node:crypto";
import { beforeAll, expect, it } from "vitest";
import { formBody } from "../../support/form-fixtures";
import { apply, confirm, prepare, type Send } from "../../support/mcp/changes";
import { discoveredTools } from "../../support/mcp/discovery";
import { pageToolsFixture } from "../../support/mcp/fixture";
import { refused } from "../../support/mcp/page-tools";
import { staffConnection } from "../../support/mcp/staff-reads";
import { staffRecords, type Records } from "../../support/mcp/staff-records";
import { caller, signInAs } from "../../support/people";

const fixture = pageToolsFixture();
let director: Send;
let own: Records;
let foreign: Records;

const call = (method: "GET" | "POST", url: string, body?: object) =>
  caller(fixture().portal.app, "demo")(fixture().cookie, method, url, body);
const newForm = async () => (await call("POST", "/api/forms", formBody(own.clientId))).json().id;
const open = async (id: string) => (await call("GET", "/api/forms/" + id)).json();

beforeAll(async () => {
  own = await staffRecords(fixture().portal, "demo");
  foreign = await staffRecords(fixture().portal, "beta");
  director = await staffConnection(fixture, ["form_withdrawal:write"]);
});

it("needs its own approval", async () => {
  const older = await staffConnection(fixture, ["forms:write", "form_review:write"]);
  expect((await discoveredTools(older)).map((tool) => tool.name)).not.toContain("withdraw_form");
});

it("refuses foreign, missing, malformed and answered forms alike", async () => {
  const refusals = new Set<string>();
  for (const id of [foreign.form, randomUUID(), "bad", own.form])
    refusals.add(await refused(director, "withdraw_form", { id }));
  expect([...refusals]).toHaveLength(1);
});

it("withdraws a form once, naming its client, and starts again when it moved on", async () => {
  const id = await newForm();
  const proof = await prepare(director, "withdraw_form", { id });
  expect(proof.summary).toContain((await open(id)).client.name);
  await apply(director, "withdraw_form", { id });
  expect((await open(id)).status).toBe("withdrawn");
  expect(await confirm(director, proof)).toHaveProperty("result.isError", true);
});

it("leaves a colleague's form to its author and the reviewers", async () => {
  const cookie = await signInAs(fixture().portal.app, "super_admin", "demo");
  const colleague = await staffConnection(fixture, ["form_withdrawal:write"], cookie);
  const id = await newForm();
  await refused(colleague, "withdraw_form", { id });
  expect((await open(id)).status).toBe("with_client");
});
