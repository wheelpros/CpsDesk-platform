import { randomUUID } from "node:crypto";
import { beforeAll, expect, it } from "vitest";
import type { InquiryDetail } from "@cpsdesk/contracts";
import { inquiryFixtures } from "../../support/inquiry-fixtures";
import { apply, confirm, prepare, type Send } from "../../support/mcp/changes";
import { inspectProof } from "../../support/mcp/confirmations.repository";
import { discoveredTools } from "../../support/mcp/discovery";
import { pageToolsFixture } from "../../support/mcp/fixture";
import { STALE, allow, refused } from "../../support/mcp/page-tools";
import { staffConnection } from "../../support/mcp/staff-reads";
import { signInAs } from "../../support/people";
import { signIn } from "../../support/test-app";

const fixture = pageToolsFixture();
let director: Send;
let inquiry: InquiryDetail;
let foreign: { inquiry: string; lead: string };

const inquiries = (host = "demo") => inquiryFixtures(fixture().portal, host);
const lead = () => inquiries().latestLead(fixture().cookie, inquiry);
const newLead = async (name: string) => {
  await inquiries().submit(inquiry, { name, email: randomUUID() + "@example.test" });
  return lead();
};
const owner = () => ({
  company: "Lead Company",
  ownerName: "Sam Lee",
  ownerEmail: randomUUID() + "@example.test",
});

beforeAll(async () => {
  const { portal, cookie } = fixture();
  inquiry = await inquiries().create(cookie);
  await inquiries().submit(inquiry);
  const beta = await signIn(portal.app, "beta");
  const theirs = await inquiries("beta").create(beta);
  await inquiries("beta").submit(theirs);
  const theirLead = await inquiries("beta").latestLead(beta, theirs);
  foreign = { inquiry: theirs.id, lead: theirLead.id };
  director = await staffConnection(fixture, ["leads:write", "inquiries:write"]);
});

it("needs its own approval, except for a closed copy the older area covers", async () => {
  const older = await staffConnection(fixture, ["inquiries:write", "inquiry_updates:write"]);
  const names = (await discoveredTools(older)).map((tool) => tool.name);
  expect(names).toContain("duplicate_inquiry");
  for (const name of ["set_lead_status", "add_lead_note", "make_lead_client", "mark_inquiry_read"])
    expect(names).not.toContain(name);
});

it("refuses foreign, missing and malformed IDs alike", async () => {
  const refusals = new Set<string>();
  for (const id of [foreign.lead, randomUUID(), "bad"]) {
    refusals.add(await refused(director, "set_lead_status", { id, status: "contacted" }));
    refusals.add(await refused(director, "add_lead_note", { id, body: "Hello" }));
    refusals.add(await refused(director, "make_lead_client", { id, ...owner() }));
  }
  for (const id of [foreign.inquiry, randomUUID(), "bad"]) {
    refusals.add(await refused(director, "mark_inquiry_read", { id }));
    refusals.add(await refused(director, "duplicate_inquiry", { id }));
  }
  expect([...refusals]).toHaveLength(1);
});

it("sets a lead's status and starts again when someone else did", async () => {
  const { id } = await newLead("Status Lead");
  const stale = await prepare(director, "set_lead_status", { id, status: "archived" });
  expect(stale.summary).toContain("Status Lead");
  await apply(director, "set_lead_status", { id, status: "contacted" });
  expect(await confirm(director, stale)).toMatchObject({ result: { content: [{ text: STALE }] } });
  expect((await lead()).status).toBe("contacted");
  await refused(director, "set_lead_status", { id, status: "contacted" });
});

it("adds one note, and Tracking records it", async () => {
  const { id } = await newLead("Noted Lead");
  const proof = await prepare(director, "add_lead_note", { id, body: "Call on Sunday" });
  const receipt = await confirm(director, proof);
  expect(await confirm(director, proof)).toEqual(receipt);
  expect((await lead()).notes.map((note) => note.body)).toEqual(["Call on Sunday"]);
  const { events } = (await inspectProof(fixture().portal, proof.code))!;
  expect(events.map((event) => event.action)).toEqual(["connected_app.change_saved"]);
});

it("turns a lead into one client and emails the owner after the change", async () => {
  const { id } = await newLead("Buyer");
  const input = owner();
  const letters = () =>
    fixture().portal.mail.sent.filter((mail) => mail.to === input.ownerEmail).length;
  const second = await prepare(director, "make_lead_client", { id, ...owner() });
  const proof = await prepare(director, "make_lead_client", { id, ...input });
  expect(letters()).toBe(0);
  await confirm(director, proof);
  expect(letters()).toBe(1);
  expect(await lead()).toMatchObject({ status: "client", client: { name: input.company } });
  expect(await confirm(director, second)).toHaveProperty("result.isError", true);
});

it("marks an inquiry's leads read and copies it closed", async () => {
  await newLead("Unread");
  const { call } = inquiries();
  const open = async (id: string) =>
    (await call(fixture().cookie, "GET", "/api/inquiries/" + id)).json();
  expect((await open(inquiry.id)).newCount).toBeGreaterThan(0);
  await apply(director, "mark_inquiry_read", { id: inquiry.id });
  expect((await open(inquiry.id)).newCount).toBe(0);
  const copy = await apply(director, "duplicate_inquiry", { id: inquiry.id });
  expect(await open(copy)).toMatchObject({ status: "closed", leadCount: 0 });
});

it("leaves other people's leads to those who manage inquiries", async () => {
  const cookie = await signInAs(fixture().portal.app, "super_admin", "demo");
  const id = await inquiries().idOf(cookie);
  await allow(fixture, id, "inquiries.read", true);
  await allow(fixture, id, "inquiries.write", true);
  await allow(fixture, id, "clients.approve", false);
  const send = await staffConnection(fixture, ["leads:write"], cookie);
  const target = await newLead("Guarded");
  const change = { id: target.id, status: "contacted" };
  const pending = await prepare(send, "set_lead_status", change);
  await allow(fixture, id, "inquiries.write", false);
  expect(await confirm(send, pending)).toHaveProperty("result.isError", true);
  await refused(send, "set_lead_status", change);
  const names = (await discoveredTools(send)).map((tool) => tool.name);
  expect(names).not.toContain("make_lead_client");
});
