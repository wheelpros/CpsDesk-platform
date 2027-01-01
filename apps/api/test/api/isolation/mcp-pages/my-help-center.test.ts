import { randomUUID } from "node:crypto";
import { beforeAll, expect, it } from "vitest";
import { myHelpCenterOutput } from "@cpsdesk/contracts";
import type { Send } from "../../support/mcp/changes";
import { clientFixture, data } from "../../support/mcp/client-accounts";
import { discoveredTools } from "../../support/mcp/discovery";
import { refused } from "../../support/mcp/page-tools";
import { caller } from "../../support/people";
import { signIn } from "../../support/test-app";

const QUESTIONS = "/api/settings/help-questions";
const fixture = clientFixture({ pageTools: true });
let owner: Send;

const ask = async (question: string, hidden = false, host = "demo") => {
  const { portal, cookie } = fixture();
  const session = host === "demo" ? cookie : await signIn(portal.app, host);
  const entry = { question, answer: "<p>Yes.</p>", hidden };
  const reply = await caller(portal.app, host)(session, "POST", QUESTIONS, entry);
  expect(reply.statusCode, reply.body).toBeLessThan(300);
  return reply.json().id as string;
};

beforeAll(async () => {
  owner = (await fixture().connect()).send;
});

it("needs its own approval", async () => {
  const { send } = await fixture().connect(undefined, ["my_files:read"]);
  const names = (await discoveredTools(send)).map((tool) => tool.name);
  for (const name of ["my_help_center", "get_my_help_answer", "list_help_questions"])
    expect(names).not.toContain(name);
});

it("shows a client what the agency published, and how to reach it", async () => {
  const shown = await ask("How do I pay?");
  await ask("Draft question", true);
  await ask("Beta only", false, "beta");
  const { call, cookie } = fixture();
  const support = { supportEmail: "help@example.test", supportWhatsapp: null };
  const before = (await call(cookie, "GET", "/api/settings/company")).json();
  const saved = await call(cookie, "PUT", "/api/settings/company", { ...before, ...support });
  expect(saved.statusCode, saved.body).toBeLessThan(300);
  const page = myHelpCenterOutput.parse(await data(owner, "my_help_center"));
  expect(page).toMatchObject({
    questions: { total: 1, items: [{ id: shown, question: "How do I pay?" }] },
    contact: { email: "help@example.test", whatsapp: null },
  });
  expect(await data(owner, "get_my_help_answer", { id: shown })).toMatchObject({
    answer: "<p>Yes.</p>",
  });
});

it("refuses hidden, foreign, missing and malformed IDs alike", async () => {
  const ids = [await ask("Hidden", true), await ask("Theirs", false, "beta"), randomUUID(), "bad"];
  const refusals = new Set<string>();
  for (const id of ids) refusals.add(await refused(owner, "get_my_help_answer", { id }));
  expect([...refusals]).toHaveLength(1);
});
