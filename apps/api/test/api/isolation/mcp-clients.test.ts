import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, expect, it } from "vitest";
import { ClientReads } from "../../../src/modules/clients/directory/clients.mcp";
import { CompanyDirectoryService } from "../../../src/modules/clients/directory/company-directory.service";
import {
  StaffAccessService,
  type StaffConnection,
} from "../../../src/modules/connected-apps/access/staff-access.service";
import { agencyIdOf, caller, signInAs } from "../support/people";
import { signIn, startTestApp, type TestApp } from "../support/test-app";

const applicationId = "cpsdesk-chatgpt";
const policy = {
  enabled: true,
  applicationId,
  allowed: {
    search_clients: ["clients.view_all"],
    get_client_overview: ["clients.view_all"],
  },
} as const;
const requested = { applicationId, approved: policy.allowed };
let portal: TestApp;
let access: StaffAccessService;
let reads: ClientReads;
let connection: StaffConnection;
let browser: ReturnType<typeof caller>;
let manager: string;
let director: string;

beforeAll(async () => {
  portal = await startTestApp({ pilot: true, redis: true });
  const { app } = portal;
  browser = caller(app, "demo");
  manager = await signInAs(app, "account_manager", "demo");
  director = await signIn(app, "demo");
  const userId = (await browser(manager, "GET", "/api/auth/me")).json().id;
  const identity = { agencyId: await agencyIdOf(app, "demo"), userId };
  access = app.get(StaffAccessService);
  reads = new ClientReads(access, app.get(CompanyDirectoryService));
  connection = { ...identity, policy, consent: await access.approve(identity, policy, requested) };
}, 120_000);

afterAll(async () => {
  await portal?.close();
});

it("uses the browser assignment before counting and paging, without matching contacts", async () => {
  const { items } = (await browser(manager, "GET", "/api/clients")).json();
  const { id, name, ownerEmail } = items[0];
  expect(items).toHaveLength(1);
  expect(ownerEmail).toBeTruthy();
  expect(await reads.search(connection, { search: name.slice(1, 5) })).toEqual({
    items: [{ id, name }],
    total: 1,
    page: 1,
    pageSize: 10,
  });
  expect(await reads.search(connection, { page: 2 })).toMatchObject({ items: [], total: 1 });
  for (const search of [ownerEmail, "%", "_", "Falcon"]) {
    expect(await reads.search(connection, { search })).toMatchObject({ items: [], total: 0 });
  }
  expect(await reads.overview(connection, { id })).toEqual({
    id,
    name,
    createdAt: items[0].createdAt,
  });
});

it("gives the same 404 for malformed, missing, unassigned and other-agency ids", async () => {
  const beta = await signIn(portal.app, "beta");
  const foreign = (await caller(portal.app, "beta")(beta, "GET", "/api/clients")).json().items[0];
  const own = (await browser(director, "GET", "/api/clients")).json().items;
  const hidden = own.find((row: { name: string }) => row.name === "Blue Dune Cafe");
  for (const id of ["bad", randomUUID(), hidden.id, foreign.id]) {
    await expect(reads.overview(connection, { id })).rejects.toMatchObject({
      status: 404,
      message: "Not found",
    });
  }
});

it("rejects a transplanted approval or caller-selected scope", async () => {
  const agencyId = await agencyIdOf(portal.app, "beta");
  const userId = (await browser(director, "GET", "/api/auth/me")).json().id;
  for (const override of [{ agencyId }, { userId }]) {
    await expect(reads.search({ ...connection, ...override }, {})).rejects.toMatchObject({
      status: 403,
    });
    await expect(reads.search(connection, override)).rejects.toMatchObject({ name: "ZodError" });
  }
});

it("requires fresh consent after promotion and rechecks permission loss after discovery", async () => {
  const path = "/api/settings/permissions/people/" + connection.userId;
  const change = async (permission: string, allowed: boolean | null) => {
    const reply = await browser(director, "PUT", path, { changes: [{ permission, allowed }] });
    expect(reply.statusCode).toBe(200);
  };
  try {
    await change("clients.view_all", true);
    expect((await browser(manager, "GET", "/api/clients")).json().total).toBe(2);
    expect((await reads.search(connection, {})).total).toBe(1);
    const consent = await access.approve(connection, policy, requested);
    const renewed = { ...connection, consent };
    expect((await reads.search(renewed, {})).total).toBe(2);
    await change("clients.view_all", false);
    expect((await reads.search(renewed, {})).total).toBe(1);
    expect((await access.discover(renewed)).has("search_clients")).toBe(true);
    await change("clients.details", false);
    expect((await browser(manager, "GET", "/api/clients")).statusCode).toBe(403);
    await expect(reads.search(renewed, {})).rejects.toMatchObject({ status: 403 });
  } finally {
    await change("clients.details", null);
    await change("clients.view_all", null);
  }
});
