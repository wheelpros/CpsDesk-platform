import { randomUUID } from "node:crypto";
import { beforeAll, expect, it } from "vitest";
import { reportTemplatesOutput, type ActivityReport } from "@cpsdesk/contracts";
import { apply, confirm, prepare, type Send } from "../../support/mcp/changes";
import { discoveredTools } from "../../support/mcp/discovery";
import { pageToolsFixture } from "../../support/mcp/fixture";
import { STALE, allow, read, refused } from "../../support/mcp/page-tools";
import { staffConnection } from "../../support/mcp/staff-reads";
import { staffRecords, type Records } from "../../support/mcp/staff-records";
import { caller, signInAs } from "../../support/people";
import { signIn } from "../../support/test-app";
import { inDays } from "../../reports/reports-testbed";

const fixture = pageToolsFixture();
let director: Send;
let own: Records;
let foreign: Records & { template: string };
let author: { id: string; cookie: string };

const portal = (cookie: string, host = "demo") =>
  caller(fixture().portal.app, host).bind(null, cookie);
const open = async (id: string): Promise<ActivityReport> =>
  (await portal(fixture().cookie)("GET", "/api/activity-reports/" + id)).json();
const plan = [{ title: "Call the printer", details: null }];
const ask = (title: string) =>
  apply(director, "request_activity_report", {
    title,
    dueDate: inDays(3),
    activities: plan,
    personIds: [author.id],
  });

beforeAll(async () => {
  const { app } = fixture().portal;
  own = await staffRecords(fixture().portal, "demo");
  const beta = portal(await signIn(app, "beta"), "beta");
  const template = await beta("POST", "/api/activity-reports/templates", {
    name: "Theirs",
    activities: plan,
  });
  foreign = { ...(await staffRecords(fixture().portal, "beta")), template: template.json().id };
  const cookie = await signInAs(app, "account_manager", "demo");
  author = { cookie, id: (await portal(cookie)("GET", "/api/auth/me")).json().id };
  director = await staffConnection(fixture, ["report_requests:write"]);
});

it("needs its own approval", async () => {
  const older = await staffConnection(fixture, [
    "reports:read",
    "reports:write",
    "report_reviews:write",
  ]);
  const names = (await discoveredTools(older)).map((tool) => tool.name);
  for (const name of ["request_activity_report", "list_report_templates", "set_report_reviewers"])
    expect(names).not.toContain(name);
});

it("refuses foreign, missing, malformed and own reports alike", async () => {
  const refusals = new Set<string>();
  for (const id of [foreign.report, randomUUID(), "bad", own.report]) {
    refusals.add(await refused(director, "update_requested_report", { id, title: "Taken" }));
    refusals.add(await refused(director, "withdraw_requested_report", { id }));
    refusals.add(await refused(director, "reopen_activity_report", { id }));
  }
  for (const id of [foreign.template, randomUUID(), "bad"]) {
    refusals.add(await refused(director, "delete_report_template", { id }));
    refusals.add(
      await refused(director, "save_report_template", { id, name: "Taken", activities: plan }),
    );
  }
  const reviewerIds = [foreign.reviewer];
  refusals.add(await refused(director, "set_report_reviewers", { id: own.report, reviewerIds }));
  const request = { title: "Taken", dueDate: inDays(3), activities: plan };
  for (const personIds of [[foreign.reviewer], [randomUUID()]])
    refusals.add(await refused(director, "request_activity_report", { ...request, personIds }));
  expect([...refusals]).toHaveLength(1);
});

it("asks for a report once and tells the person after the change", async () => {
  const input = {
    title: "Print run",
    dueDate: inDays(3),
    activities: plan,
    personIds: [author.id],
  };
  const notices = async () =>
    (await portal(author.cookie)("GET", "/api/notifications")).json().total as number;
  const before = await notices();
  const proof = await prepare(director, "request_activity_report", input);
  expect(await notices()).toBe(before);
  const receipt = await confirm(director, proof);
  expect(await confirm(director, proof)).toEqual(receipt);
  expect(await notices()).toBe(before + 1);
  await refused(director, "request_activity_report", { ...input, dueDate: inDays(-3) });
});

it("changes only the given parts of a plan, then takes it back", async () => {
  const id = await ask("First title");
  const stale = await prepare(director, "withdraw_requested_report", { id });
  await apply(director, "update_requested_report", { id, title: "Second title" });
  expect(await open(id)).toMatchObject({ title: "Second title", activities: plan });
  expect(await confirm(director, stale)).toMatchObject({ result: { content: [{ text: STALE }] } });
  await apply(director, "withdraw_requested_report", { id });
  expect(await open(id)).toHaveProperty("error");
});

it("changes who reviews a report", async () => {
  const id = await ask("Reviewed by others");
  await apply(director, "set_report_reviewers", { id, reviewerIds: [own.reviewer] });
  expect((await open(id)).reviewers.map((person) => person.id)).toEqual([own.reviewer]);
});

it("adds, replaces and deletes a template", async () => {
  const names = async () =>
    reportTemplatesOutput
      .parse(await read(director, "list_report_templates"))
      .items.map((item) => item.name);
  const id = await apply(director, "save_report_template", { name: "Weekly", activities: plan });
  const stale = await prepare(director, "delete_report_template", { id });
  await apply(director, "save_report_template", { id, name: "Monthly", activities: plan });
  expect(await names()).toContain("Monthly");
  expect(await names()).not.toContain("Theirs");
  expect(await confirm(director, stale)).toMatchObject({ result: { content: [{ text: STALE }] } });
  await apply(director, "delete_report_template", { id });
  expect(await names()).not.toContain("Monthly");
});

it("keeps requests to those who may make them, and reopening to the Director", async () => {
  const { app } = fixture().portal;
  const cookie = await signInAs(app, "super_admin", "demo");
  const { id } = (await portal(cookie)("GET", "/api/auth/me")).json();
  await allow(fixture, id, "pages.daily_reports", true);
  await allow(fixture, id, "reports.self", true);
  await allow(fixture, id, "reports.create", true);
  const send = await staffConnection(fixture, ["report_requests:write"], cookie);
  const names = async () => (await discoveredTools(send)).map((tool) => tool.name);
  expect(await names()).toContain("request_activity_report");
  expect(await names()).not.toContain("reopen_activity_report");
  const template = { name: "Mine", activities: plan };
  const pending = await prepare(send, "save_report_template", template);
  await allow(fixture, id, "reports.create", false);
  expect(await confirm(send, pending)).toHaveProperty("result.isError", true);
  expect(await names()).not.toContain("request_activity_report");
  expect(await names()).toContain("list_report_templates");
});
