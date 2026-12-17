import { afterAll, afterEach, beforeAll, expect, it, vi } from "vitest";
import {
  connectionPage,
  connectionPolicy,
  savedConnectionPolicy,
  type AccessScope,
} from "@cpsdesk/contracts";
import { createDb, desc, eq, mcpCalls, withTenant } from "@cpsdesk/db";
import { GrantsRepository } from "../../../src/modules/connected-apps/grants/grants.repository";
import { hashToken } from "../../../src/core/auth/tokens";
import { AccessCatalog } from "../../../src/modules/oauth/access-catalog";
import { mcpFixture, type Pair, type Rpc } from "../support/mcp/fixture";
import { authorize } from "../support/mcp/oauth/authorization";
import { issuer } from "../support/mcp/oauth/issuer";
import { allowApps, everyApp } from "../support/mcp/policy";
import { exchange, invoke } from "../support/mcp/requests";
import { agencyIdOf, caller, signInAs } from "../support/people";
import { hostOf } from "../support/test-app";

const areas: AccessScope[] = ["clients:read", "projects:read"];
const scope = ["whoami", ...areas].join(" ");
const settings = "/api/settings/connected-apps";

const fixture = mcpFixture();
// No area is released yet, so this suite stands in for a release that offers two.
beforeAll(() => {
  vi.spyOn(AccessCatalog.prototype, "released", "get").mockReturnValue(areas);
});
afterAll(() => {
  vi.restoreAllMocks();
});
afterEach(() => allowApps(fixture().portal));

const allow = (access: AccessScope[], apps = everyApp) =>
  allowApps(fixture().portal, apps, "demo", access);

async function connect(cookie: string, access: string[], asked = scope) {
  const { first, second } = fixture();
  let page = "";
  const { code, error, ...proof } = await authorize(first.fetch, cookie, "allow", {
    scope: asked,
    access,
    onPage: (html) => {
      page = html;
    },
  });
  expect(error).toBeNull();
  const reply = await exchange(second.fetch, { ...proof, code, grant_type: "authorization_code" });
  expect(reply.status).toBe(200);
  return { page, ...((await reply.json()) as Pair & { scope: string }) };
}

async function capabilities(token: string) {
  const reply = (await (await invoke(fixture().second.fetch, token)).json()) as Rpc;
  return (reply.result?.structuredContent as { capabilities: string[] }).capabilities;
}

async function changePermission(userId: string, permission: string, allowed: boolean | null) {
  const { portal, cookie } = fixture();
  const path = "/api/settings/permissions/people/" + userId;
  const changes = [{ permission, allowed }];
  const reply = await caller(portal.app, "demo")(cookie, "PUT", path, { changes });
  expect(reply.statusCode).toBe(200);
}

it("advertises the released areas in discovery and the sign-in challenge", async () => {
  const { first } = fixture();
  for (const path of [
    "/.well-known/oauth-authorization-server",
    "/.well-known/oauth-protected-resource/api/mcp",
  ]) {
    const document = await (await first.fetch(path)).json();
    expect(document).toMatchObject({ scopes_supported: ["whoami", ...areas] });
  }
  const challenge = (await invoke(first.fetch, "")).headers.get("www-authenticate");
  expect(challenge).toContain(`scope="${scope}"`);
});

it("gives an app only the areas the person leaves ticked", async () => {
  const { cookie } = fixture();
  await allow(areas);
  const one = await connect(cookie, ["projects:read"]);
  for (const area of areas) expect(one.page).toContain(`value="${area}" checked`);
  expect(one.scope).toBe("whoami projects:read");
  expect(await capabilities(one.access_token)).toEqual(["whoami", "projects:read"]);

  const both = await connect(cookie, areas);
  expect(await capabilities(both.access_token)).toEqual(["whoami", ...areas]);

  const none = await connect(cookie, []);
  expect(await capabilities(none.access_token)).toEqual(["whoami"]);
});

it("keeps the approved areas through a refresh", async () => {
  const { first, cookie } = fixture();
  await allow(areas);
  const { refresh_token } = await connect(cookie, ["clients:read"]);
  const reply = await exchange(first.fetch, { grant_type: "refresh_token", refresh_token });
  const next = (await reply.json()) as Pair;
  expect(await capabilities(next.access_token)).toEqual(["whoami", "clients:read"]);
});

it("shows and accepts only areas the Director allows and the person can open", async () => {
  const { first, cookie, portal } = fixture();
  await allow(["clients:read"]);
  const { page } = await connect(cookie, ["clients:read"]);
  expect(page).not.toContain("projects:read");

  const choose = (access: string[], session = cookie) =>
    authorize(first.fetch, session, "allow", { scope, access });
  await expect(choose(["projects:read"])).rejects.toThrow("(403)");
  await expect(choose(["clients:delete"])).rejects.toThrow("(400)");

  await allow(areas);
  const admin = await signInAs(portal.app, "account_manager", "demo");
  const { id } = (await caller(portal.app, "demo")(admin, "GET", "/api/auth/me")).json();
  await changePermission(id, "clients.details", false);
  try {
    await expect(choose(["clients:read"], admin)).rejects.toThrow("(403)");
    expect((await connect(admin, ["projects:read"])).page).not.toContain("clients:read");
  } finally {
    await changePermission(id, "clients.details", null);
  }
});

it("refuses a choice made before the person's own access changed", async () => {
  const { first, portal } = fixture();
  await allow(areas);
  const admin = await signInAs(portal.app, "account_manager", "demo");
  const { id } = (await caller(portal.app, "demo")(admin, "GET", "/api/auth/me")).json();
  const beforeDecision = () => changePermission(id, "clients.details", false);
  try {
    await expect(
      authorize(first.fetch, admin, "allow", { scope, access: [], beforeDecision }),
    ).rejects.toThrow("(403)");
  } finally {
    await changePermission(id, "clients.details", null);
  }
});

it("refuses scopes outside the release", async () => {
  const { first, cookie } = fixture();
  for (const asked of ["whoami meetings:read", "clients:read"])
    await expect(authorize(first.fetch, cookie, "allow", { scope: asked })).rejects.toThrow();
});

it("narrows a live connection when the Director or a permission closes an area", async () => {
  const { portal } = fixture();
  await allow(areas);
  const manager = await signInAs(portal.app, "account_manager", "demo");
  const { id } = (await caller(portal.app, "demo")(manager, "GET", "/api/auth/me")).json();
  const { access_token } = await connect(manager, areas);

  await changePermission(id, "clients.details", false);
  expect(await capabilities(access_token)).toEqual(["whoami", "projects:read"]);
  await changePermission(id, "clients.details", null);

  await allow(["clients:read"]);
  expect(await capabilities(access_token)).toEqual(["whoami", "clients:read"]);
});

it("never widens an identity approval when areas are allowed later", async () => {
  const { cookie } = fixture();
  await allow([]);
  const { access_token, page } = await connect(cookie, [], "whoami");
  expect(page).not.toContain("<fieldset");
  await allow(areas);
  expect(await capabilities(access_token)).toEqual(["whoami"]);
});

it("saves the Director's areas and refuses ones this release doesn't offer", async () => {
  const { portal, cookie } = fixture();
  const send = (method: "GET" | "PUT", url: string, payload?: object) =>
    portal.app.inject({
      method,
      url,
      payload,
      headers: { host: hostOf("demo"), origin: issuer, cookie },
    });
  const { revision, available } = connectionPolicy.parse((await send("GET", settings)).json());
  expect(available).toEqual(areas);
  const save = (access: string[]) =>
    send("PUT", settings, {
      revision,
      staffEnabled: true,
      applications: everyApp.map((id) => ({ id, access })),
    });
  expect((await save(["meetings:read"])).statusCode).toBe(400);
  const { access_token } = await connect(cookie, []);
  const saved = savedConnectionPolicy.parse((await save(["projects:read"])).json());
  expect(saved.disconnected).toBe(0);
  expect(saved.policy.applications.map((app) => app.access)).toEqual([
    ["projects:read"],
    ["projects:read"],
  ]);
  expect(await capabilities(access_token)).toEqual(["whoami"]);
  const [change] = (await send("GET", "/api/audit-events")).json().items;
  expect(JSON.stringify(change)).toContain("Claude (projects:read)");
});

it("lists what each connection can still view and binds its limits to the owner", async () => {
  const { portal, cookie, user } = fixture();
  await allow(areas);
  await connect(cookie, areas);
  const mine = async () =>
    connectionPage.parse(
      (await caller(portal.app, "demo")(cookie, "GET", "/api/me/connected-apps")).json(),
    ).items[0]!.capabilities;
  expect(await mine()).toEqual(["whoami", ...areas]);
  await allow(["projects:read"]);
  expect(await mine()).toEqual(["whoami", "projects:read"]);

  const grants = portal.app.get(GrantsRepository);
  const demo = await agencyIdOf(portal.app, "demo");
  const beta = await agencyIdOf(portal.app, "beta");
  const { db, pool } = createDb(portal.database.appUrl, 1);
  try {
    await invoke(fixture().first.fetch, (await connect(cookie, ["projects:read"])).access_token);
    const [call] = await withTenant(db, demo, (tx) =>
      tx
        .select()
        .from(mcpCalls)
        .where(eq(mcpCalls.actorId, user.id))
        .orderBy(desc(mcpCalls.createdAt))
        .limit(1),
    );
    expect(call!.requestId).toEqual(expect.any(String));
    const owned = { accountId: user.id, providerHash: call!.grantHash! };
    expect(await grants.limits(demo, owned)).toMatchObject({ allowed: ["projects:read"] });
    for (const [agencyId, identity] of [
      [beta, owned],
      [demo, { ...owned, accountId: beta }],
      [demo, { ...owned, providerHash: hashToken("other") }],
    ] as const)
      expect(await grants.limits(agencyId, identity)).toBeUndefined();
  } finally {
    await pool.end();
  }
});
