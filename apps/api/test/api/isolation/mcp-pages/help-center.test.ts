import { randomUUID } from "node:crypto";
import { beforeAll, beforeEach, expect, it } from "vitest";
import { helpQuestionOutput, helpQuestionsOutput } from "@cpsdesk/contracts";
import { apply, confirm, prepare, type Send } from "../../support/mcp/changes";
import { discoveredTools } from "../../support/mcp/discovery";
import { pageToolsFixture } from "../../support/mcp/fixture";
import { STALE, allow, read, refused } from "../../support/mcp/page-tools";
import { staffConnection } from "../../support/mcp/staff-reads";
import { caller, signInAs } from "../../support/people";
import { signIn } from "../../support/test-app";

const QUESTIONS = "/api/settings/help-questions";
const fixture = pageToolsFixture();
let director: Send;
let foreign: string;

const portal = (cookie = fixture().cookie, host = "demo") =>
  caller(fixture().portal.app, host).bind(null, cookie);
const written = async () =>
  (await portal()("GET", QUESTIONS)).json().items as { id: string; question: string }[];
const add = (question: string, more: object = {}) =>
  apply(director, "add_help_question", { question, answer: "<p>Yes.</p>", ...more });

beforeAll(async () => {
  const beta = portal(await signIn(fixture().portal.app, "beta"), "beta");
  const entry = { question: "Beta only", answer: "<p>Secret</p>", hidden: false };
  foreign = (await beta("POST", QUESTIONS, entry)).json().id;
  director = await staffConnection(fixture, ["help_center:read", "help_center:write"]);
});
beforeEach(async () => {
  for (const { id } of await written()) await portal()("DELETE", `${QUESTIONS}/${id}`);
});

it("needs the right to write the Help Center, and its own approval", async () => {
  const older = await staffConnection(fixture, ["settings:read", "company:write"]);
  expect((await discoveredTools(older)).map((tool) => tool.name)).not.toContain(
    "list_help_questions",
  );
  const cookie = await signInAs(fixture().portal.app, "admin", "demo");
  const me = (await portal(cookie)("GET", "/api/auth/me")).json();
  await allow(fixture, me.id, "help.manage", true);
  const send = await staffConnection(fixture, ["help_center:read", "help_center:write"], cookie);
  const pending = await prepare(send, "add_help_question", { question: "Mine?", answer: "Yes." });
  await allow(fixture, me.id, "help.manage", null);
  expect(await confirm(send, pending)).not.toHaveProperty("result.structuredContent");
  expect(await discoveredTools(send)).not.toContainEqual(
    expect.objectContaining({ name: "add_help_question" }),
  );
  expect(await written()).toEqual([]);
});

it("refuses foreign, missing and malformed IDs alike", async () => {
  const mine = await add("Mine");
  const other = await add("Another");
  const reads = new Set<string>();
  const refusals = new Set<string>();
  for (const id of [foreign, randomUUID(), "bad"]) {
    reads.add(await refused(director, "get_help_question", { id }));
    refusals.add(await refused(director, "update_help_question", { id, question: "Taken over" }));
    refusals.add(await refused(director, "remove_help_question", { id }));
    refusals.add(await refused(director, "reorder_help_questions", { ids: [id, mine] }));
    refusals.add(await refused(director, "reorder_help_questions", { ids: [id, other, mine] }));
  }
  refusals.add(await refused(director, "reorder_help_questions", { ids: [mine, mine] }));
  refusals.add(await refused(director, "reorder_help_questions", { ids: [mine, other] }));
  expect([...reads]).toHaveLength(1);
  expect([...refusals]).toHaveLength(1);
});

it("lists questions without their answers, and reads one with it", async () => {
  const id = await add("How do I pay?", { hidden: true });
  const list = helpQuestionsOutput.parse(await read(director, "list_help_questions"));
  expect(list).toMatchObject({
    total: 1,
    items: [{ id, question: "How do I pay?", hidden: true }],
  });
  expect(JSON.stringify(list)).not.toMatch(/Yes\.|Beta only/);
  const one = helpQuestionOutput.parse(await read(director, "get_help_question", { id }));
  expect(one).toMatchObject({ answer: "<p>Yes.</p>" });
});

it("keeps only the formatting the portal allows, and refuses an empty answer", async () => {
  const id = await add("Safe?", { answer: "<p onclick='x()'>Hi<script>x()</script></p>" });
  expect(await read(director, "get_help_question", { id })).toMatchObject({ answer: "<p>Hi</p>" });
  await refused(director, "add_help_question", { question: "Empty?", answer: "<p> </p>" });
  await refused(director, "update_help_question", { id, answer: "<p></p>" });
});

it("changes only what was given, and goes stale when someone else changes it", async () => {
  const id = await add("Opening hours");
  const stale = await prepare(director, "update_help_question", { id, question: "Hours" });
  const proof = await prepare(director, "update_help_question", { id, hidden: true });
  expect(proof.summary).toContain("Opening hours");
  expect(proof.summary).toMatch(/replaces =\s+1\. "hidden"/);
  await confirm(director, proof);
  expect(await read(director, "get_help_question", { id })).toEqual({
    id,
    question: "Opening hours",
    answer: "<p>Yes.</p>",
    hidden: true,
  });
  expect(await confirm(director, stale)).toMatchObject({ result: { content: [{ text: STALE }] } });
  await refused(director, "update_help_question", { id, hidden: true });
});

it("reorders and removes questions, naming them in the summary", async () => {
  const [first, second] = [await add("First"), await add("Second")];
  const proof = await prepare(director, "reorder_help_questions", { ids: [second, first] });
  expect(proof.summary).toMatch(/"Second".*\n.*"First"/);
  await confirm(director, proof);
  expect((await written()).map((item) => item.id)).toEqual([second, first]);
  const removal = await prepare(director, "remove_help_question", { id: second });
  expect(removal.summary).toContain("Second");
  await confirm(director, removal);
  expect((await written()).map((item) => item.id)).toEqual([first]);
});
