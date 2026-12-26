import { randomUUID } from "node:crypto";
import { beforeAll, expect, it } from "vitest";
import { clientPhasesOutput, clientPostOutput, myFilesOutput } from "@cpsdesk/contracts";
import { checklist, formBody, question, simple } from "../../support/form-fixtures";
import { uploader } from "../../support/library-fixtures";
import { apply, confirm, prepare, type Send } from "../../support/mcp/changes";
import { clientFixture, data } from "../../support/mcp/client-accounts";
import { discoveredTools } from "../../support/mcp/discovery";
import { STALE, refused } from "../../support/mcp/page-tools";
import { projectBody } from "../../support/project-fixtures";
import { staffRecords, type Records } from "../../support/mcp/staff-records";

const fixture = clientFixture({ pageTools: true });
const APPROVED = { answer: "approved", comment: null };
let owner: Send;
let own: Records;
let foreign: Records;
let projectId: string;

const staff = (method: "GET" | "POST" | "PUT" | "PATCH", url: string, body?: object) =>
  fixture().call(fixture().cookie, method, "/api/" + url, body);
const mine = async (url: string) =>
  (await fixture().call(fixture().owner, "GET", "/api/" + url)).json();
const made = async (url: string, body: object) => {
  const reply = await staff("POST", url, body);
  expect(reply.statusCode, reply.body).toBeLessThan(300);
  return reply.json().id as string;
};
const askedPhase = async (memberId: string | null = null) => {
  const id = await made(`projects/${projectId}/phases`, {
    title: "Homepage",
    publishNow: false,
    date: null,
    time: null,
    link: null,
    description: "First version",
    notes: "private sentinel",
    priority: "low",
    dueDate: null,
    teammates: [],
  });
  await staff("POST", `projects/${projectId}/phases/${id}/approval`, { note: "OK?", memberId });
  return id;
};
const requested = async () => {
  const body = { topic: "Budget", notes: "Bring figures" };
  const { call, owner: cookie } = fixture();
  return (await call(cookie, "POST", "/api/my-meetings", body)).json().id as string;
};

beforeAll(async () => {
  const { portal, connect } = fixture();
  own = await staffRecords(portal, "demo");
  foreign = await staffRecords(portal, "beta");
  projectId = await made("projects", projectBody(own.clientId));
  owner = (await connect()).send;
});

it("needs its own approval, and leaves the company's details to its owner", async () => {
  const { connect, login } = fixture();
  const teammate = await login("teammate");
  const { send, page } = await connect(teammate, ["my_forms:write", "my_projects:read"]);
  expect(page).toContain("my_approvals:write");
  expect(page).not.toContain("my_company:write");
  const names = (await discoveredTools(send)).map((tool) => tool.name);
  expect(names).toEqual(expect.arrayContaining(["save_my_form_draft", "list_my_project_phases"]));
  for (const name of ["answer_post_approval", "list_my_files", "cancel_my_meeting"])
    expect(names).not.toContain(name);
});

it("refuses other companies', missing and malformed records alike", async () => {
  const refusals = new Set<string>();
  for (const id of [
    foreign.post,
    foreign.phase,
    foreign.form,
    foreign.meeting,
    randomUUID(),
    "bad",
  ]) {
    refusals.add(await refused(owner, "answer_post_approval", { id, ...APPROVED }));
    refusals.add(await refused(owner, "answer_phase_approval", { projectId, id, ...APPROVED }));
    refusals.add(await refused(owner, "update_my_meeting_request", { id, topic: "Mine" }));
    refusals.add(await refused(owner, "withdraw_my_meeting_request", { id }));
    refusals.add(await refused(owner, "cancel_my_meeting", { id }));
    const answers = { [randomUUID()]: "x" };
    refusals.add(await refused(owner, "save_my_form_draft", { id, answers }));
  }
  expect([...refusals]).toHaveLength(1);
  const reads = new Set<string>();
  for (const id of [foreign.post, foreign.phase, randomUUID(), "bad"]) {
    reads.add(await refused(owner, "get_my_post", { id }));
    reads.add(await refused(owner, "get_my_phase", { projectId, id }));
    reads.add(await refused(owner, "list_my_project_phases", { projectId: id }));
  }
  expect([...reads]).toHaveLength(1);
});

it("answers a post once, after showing what was asked", async () => {
  const post = clientPostOutput.parse(await data(owner, "get_my_post", { id: own.post }));
  expect(post).toMatchObject({ caption: "Launch", can: { answer: true } });
  const unsaid = { id: own.post, answer: "changes_requested", comment: null };
  await refused(owner, "answer_post_approval", unsaid);
  const stale = await prepare(owner, "answer_post_approval", { id: own.post, ...APPROVED });
  expect(stale.summary).toContain("Campaign");
  await apply(owner, "answer_post_approval", { ...unsaid, comment: "Shorter, please" });
  expect(await staff("GET", "content/" + own.post).then((reply) => reply.json())).toMatchObject({
    approval: "changes_requested",
  });
  expect(await confirm(owner, stale)).toHaveProperty("result.isError", true);
});

it("counts an answer only for the version the client was shown", async () => {
  const post = {
    title: "Teaser",
    clientId: own.clientId,
    platform: null,
    type: "videos",
    shape: "story",
    caption: "First words",
    link: null,
    priority: "low",
    dueDate: null,
    notes: null,
    date: null,
    time: null,
    publishNow: false,
    teammates: [],
  };
  const id = await made("content", post);
  const asked = await staff("POST", `content/${id}/approval`, { note: null });
  expect(asked.statusCode, asked.body).toBeLessThan(300);
  const shown = await prepare(owner, "answer_post_approval", { id, ...APPROVED });
  const { version } = asked.json();
  const edited = await staff("PATCH", "content/" + id, { ...post, caption: "Second", version });
  expect(edited.statusCode, edited.body).toBe(200);
  expect(await confirm(owner, shown)).toMatchObject({ result: { content: [{ text: STALE }] } });
  await apply(owner, "answer_post_approval", { id, ...APPROVED });
  expect((await staff("GET", "content/" + id)).json()).toMatchObject({ approval: "approved" });
});

it("answers a phase, by whoever was asked", async () => {
  const { connect, login } = fixture();
  const teammate = (await connect(await login("teammate"), ["my_approvals:write"])).send;
  const id = await askedPhase();
  const input = { projectId, id, ...APPROVED };
  await refused(teammate, "answer_phase_approval", input);
  const listed = await data(owner, "list_my_project_phases", { projectId });
  expect(clientPhasesOutput.parse(listed).items).toContainEqual(
    expect.objectContaining({ id, approval: "pending" }),
  );
  await data(owner, "get_my_phase", { projectId, id });
  await apply(owner, "answer_phase_approval", input);
  const phase = await staff("GET", `projects/${projectId}/phases/${id}`);
  expect(phase.json()).toMatchObject({ approval: "approved", visibility: "draft" });
});

it("lists shared files by name only", async () => {
  const upload = (name: string) =>
    uploader(fixture().portal, "demo").upload(fixture().cookie, { name });
  const shared = await upload("brand-guide.pdf");
  await upload("internal.pdf");
  await staff("POST", "library/shares", { fileIds: [shared.id], clientIds: [own.clientId] });
  const page = await data(owner, "list_my_files", { search: "brand" });
  expect(myFilesOutput.parse(page).items).toMatchObject([{ name: "brand-guide.pdf" }]);
  expect(JSON.stringify(await data(owner, "list_my_files"))).not.toMatch(/internal|\/api\//);
});

it("changes and withdraws a request, and cancels a meeting", async () => {
  const id = await requested();
  const stale = await prepare(owner, "withdraw_my_meeting_request", { id });
  await apply(owner, "update_my_meeting_request", { id, topic: "Yearly budget" });
  expect(await mine("my-meetings/" + id)).toMatchObject({
    topic: "Yearly budget",
    notes: "Bring figures",
  });
  expect(await confirm(owner, stale)).toMatchObject({ result: { content: [{ text: STALE }] } });
  await refused(owner, "cancel_my_meeting", { id });
  await apply(owner, "withdraw_my_meeting_request", { id });
  await refused(owner, "update_my_meeting_request", { id, topic: "Again" });
  const { items } = await mine("my-meetings/upcoming");
  const booked = items.find((item: { actions: string[] }) => item.actions.includes("cancel"));
  await apply(owner, "cancel_my_meeting", { id: booked.id, reason: "Away" });
  expect(await mine("my-meetings/" + booked.id)).toMatchObject({ status: "cancelled" });
});

it("saves a draft over the last one without sending it", async () => {
  const sections = simple(question(), checklist(["Radio", "Print"]));
  const id = await made("forms", formBody(own.clientId, { sections }));
  const [text, list] = (await mine("me/forms/" + id)).sections[0].questions;
  await refused(owner, "save_my_form_draft", { id, answers: { [text.id]: ["Radio"] } });
  await apply(owner, "save_my_form_draft", { id, answers: { [text.id]: "Furniture" } });
  await apply(owner, "save_my_form_draft", { id, answers: { [list.id]: ["Print"] } });
  expect(await mine("me/forms/" + id)).toMatchObject({
    status: "waiting",
    draft: { [text.id]: "Furniture", [list.id]: ["Print"] },
  });
});

it("changes only the company details given", async () => {
  const before = await mine("me/company");
  const proof = await prepare(owner, "update_my_company", { description: "Tables and chairs" });
  await apply(owner, "update_my_company", { legalName: "Northwind Ltd" });
  expect(await confirm(owner, proof)).toMatchObject({ result: { content: [{ text: STALE }] } });
  expect(await mine("me/company")).toEqual({ ...before, legalName: "Northwind Ltd" });
  await refused(owner, "update_my_company", {});
});
