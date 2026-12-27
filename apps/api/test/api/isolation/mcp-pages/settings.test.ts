import { randomUUID } from "node:crypto";
import { beforeAll, expect, it } from "vitest";
import { departmentsOutput, staffListOutput } from "@cpsdesk/contracts";
import { apply, confirm, prepare, type Send } from "../../support/mcp/changes";
import { discoveredTools } from "../../support/mcp/discovery";
import { pageToolsFixture } from "../../support/mcp/fixture";
import { ageInvitation } from "../../support/mcp/invitation-age.repository";
import { STALE, read, refused } from "../../support/mcp/page-tools";
import { staffConnection } from "../../support/mcp/staff-reads";
import { caller, signInAs } from "../../support/people";
import { signIn } from "../../support/test-app";

const fixture = pageToolsFixture();
let director: Send;
let foreign: { person: string; department: string };

const areas = ["staff:read", "staff:write", "settings:read", "company:write"] as const;
const portal = (cookie = fixture().cookie, host = "demo") =>
  caller(fixture().portal.app, host).bind(null, cookie);
const staff = async (args: object = {}) =>
  staffListOutput.parse(await read(director, "list_staff", args));
const departments = async () =>
  departmentsOutput.parse(await read(director, "list_departments")).items;
const company = async () => (await portal()("GET", "/api/settings/company")).json();
const invite = async () => {
  const email = randomUUID() + "@example.test";
  const body = { name: "New Person", email, role: "admin", departmentId: null, reportsToId: null };
  const reply = await portal()("POST", "/api/settings/staff", body);
  return { email, id: reply.json().id as string };
};

beforeAll(async () => {
  const beta = portal(await signIn(fixture().portal.app, "beta"), "beta");
  const department = await beta("POST", "/api/settings/departments", { name: "Beta only" });
  const people = await beta("GET", "/api/settings/staff");
  foreign = { department: department.json().id, person: people.json().items[0].id };
  director = await staffConnection(fixture, [...areas]);
});

it("needs its own approval, except where an older area already covers it", async () => {
  const older = await staffConnection(fixture, ["staff:write", "settings:read", "website:write"]);
  const names = (await discoveredTools(older)).map((tool) => tool.name);
  expect(names).toEqual(expect.arrayContaining(["resend_staff_invitation", "list_departments"]));
  for (const name of ["list_staff", "update_company_details", "save_department", "remove_logo"])
    expect(names).not.toContain(name);
});

it("lists this agency's staff and departments only, without private details", async () => {
  const page = await read(director, "list_staff");
  expect(staffListOutput.parse(page).total).toBeGreaterThan(1);
  expect(JSON.stringify(page)).not.toMatch(
    /photoUrl|lastSignIn|TwoStep|version|pendingEmail|beta\.test/i,
  );
  expect(JSON.stringify(await departments())).not.toContain("Beta only");
  for (const departmentId of [foreign.department, randomUUID(), "bad"])
    expect(await staff({ departmentId })).toMatchObject({ total: 0, items: [] });
});

it("refuses foreign, missing, malformed and joined records alike", async () => {
  const joined = (await staff({ status: "active" })).items[0]!.id;
  const refusals = new Set<string>();
  for (const id of [foreign.person, randomUUID(), "bad", joined])
    refusals.add(await refused(director, "resend_staff_invitation", { id }));
  for (const id of [foreign.department, randomUUID(), "bad"]) {
    refusals.add(await refused(director, "save_department", { id, name: "Taken" }));
    refusals.add(await refused(director, "set_department_archived", { id, archived: true }));
  }
  await apply(director, "remove_logo", { variant: "dark" });
  refusals.add(await refused(director, "remove_logo", { variant: "dark" }));
  expect([...refusals]).toHaveLength(1);
  await refused(director, "set_time_zone", { timeZone: "Etc/Unknown" });
});

it("sends an invited person one new link, after the change", async () => {
  const { id, email } = await invite();
  await ageInvitation(fixture().portal, id, 2);
  const letters = () => fixture().portal.mail.sent.filter((mail) => mail.to === email).length;
  const before = letters();
  const proof = await prepare(director, "resend_staff_invitation", { id });
  expect(proof.summary).toContain("New Person");
  expect(letters()).toBe(before);
  const receipt = await confirm(director, proof);
  expect(await confirm(director, proof)).toEqual(receipt);
  expect(letters()).toBe(before + 1);
});

it("sends a new link to someone whose invitation has expired", async () => {
  const { id, email } = await invite();
  await ageInvitation(fixture().portal, id, 365 * 24 * 60);
  expect((await staff({ status: "expired" })).items).toContainEqual(
    expect.objectContaining({ id }),
  );
  await apply(director, "resend_staff_invitation", { id });
  expect((await staff({ status: "invited", search: email })).items).toMatchObject([{ id }]);
});

it("adds, renames and archives a department", async () => {
  const id = await apply(director, "save_department", { name: "Print" });
  await refused(director, "save_department", { name: "print" });
  const stale = await prepare(director, "set_department_archived", { id, archived: true });
  await apply(director, "save_department", { id, name: "Print and post" });
  expect(await confirm(director, stale)).toMatchObject({ result: { content: [{ text: STALE }] } });
  await apply(director, "set_department_archived", { id, archived: true });
  expect(await departments()).toContainEqual(
    expect.objectContaining({ id, name: "Print and post", archived: true }),
  );
});

it("changes only the company details given", async () => {
  const before = await company();
  const stale = await prepare(director, "update_company_details", { name: "Other" });
  await apply(director, "update_company_details", { supportEmail: "Help@Example.test" });
  expect(await company()).toEqual({ ...before, supportEmail: "help@example.test" });
  expect(await confirm(director, stale)).toMatchObject({ result: { content: [{ text: STALE }] } });
  await refused(director, "update_company_details", {});
});

it("sets the time zone and the brand colour", async () => {
  await apply(director, "set_time_zone", { timeZone: "Africa/Cairo" });
  const zone = await portal()("GET", "/api/settings/time-zone");
  expect(zone.json()).toMatchObject({ timeZone: "Africa/Cairo", settled: true });
  await refused(director, "set_time_zone", { timeZone: "Africa/Cairo" });
  await apply(director, "set_brand_color", { color: "#0055aa" });
  const brand = await portal()("GET", "/api/settings/branding");
  expect(JSON.stringify(brand.json()).toLowerCase()).toContain("#0055aa");
  await refused(director, "set_brand_color", { color: "blue" });
});

it("stays with the Director, who alone may hold these permissions", async () => {
  const cookie = await signInAs(fixture().portal.app, "super_admin", "demo");
  const send = await staffConnection(fixture, ["work_notes:write"], cookie);
  const names = (await discoveredTools(send)).map((tool) => tool.name);
  for (const name of ["list_staff", "resend_staff_invitation", "save_department"]) {
    expect(names).not.toContain(name);
    const reply = await (await send({ name, args: { name: "Mine" } })).json();
    expect(reply).not.toHaveProperty("result.structuredContent");
  }
});
