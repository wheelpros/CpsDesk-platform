import { beforeAll, afterAll, expect, vi } from "vitest";
import { CallBudget } from "../../../../src/modules/mcp/limits/call-budget";
import { approvedCode } from "./oauth/authorization";
import { hostOf, signIn, startTestApp, type TestApp } from "../test-app";
import { replica } from "./replica";
import { allowApps } from "./policy";
import { exchange } from "./requests";

export type Pair = { access_token: string; refresh_token: string; error_description?: string };
export type Rpc = {
  result?: { isError?: boolean; tools: unknown; structuredContent: unknown };
  error?: { code: number; message: string };
};
export function mcpFixture(
  cimd = false,
  coreReads = false,
  staffReads = false,
  changes = false,
  images = false,
  shared = false,
  adminChanges = false,
  teamForms = false,
  clientAccounts = false,
  formDeletion = false,
  pageTools = false,
) {
  let portal: TestApp;
  let first: Awaited<ReturnType<typeof replica>>;
  let second: typeof first;

  let cookie: string;
  let user: { id: string; name: string };

  beforeAll(async () => {
    portal = await startTestApp({
      redis: true,
      pilot: true,
      coreReads,
      staffReads,
      changes,
      images,
      shared,
      adminChanges,
      teamForms,
      clientAccounts,
      formDeletion,
      pageTools,
    });
    if (cimd) portal.config.MCP_OAUTH_CIMD = true;
    await allowApps(portal);
    first = await replica(portal);
    second = await replica(portal);
    cookie = await signIn(portal.app, "demo");
    user = (
      await portal.app.inject({ url: "/api/auth/me", headers: { host: hostOf("demo"), cookie } })
    ).json();
  });
  afterAll(async () => {
    await Promise.all([first?.close(), second?.close()]);

    await portal?.close();
  });

  async function tokens(session = cookie, client?: "Claude" | "ChatGPT") {
    const code = await approvedCode(first.fetch, session, client);
    const reply = await exchange(second.fetch, code);
    const body = (await reply.json()) as Pair;
    expect(reply.status, body.error_description).toBe(200);
    expect(body.refresh_token).toBeTruthy();
    return body;
  }

  return () => ({ portal, first, second, cookie, user, tokens });
}
/** One test tries many tools, so the calls a minute allows are left to the capacity tests. */
export function unlimitedCalls() {
  beforeAll(() => {
    const permit = { allowed: true as const, release: () => Promise.resolve() };
    vi.spyOn(CallBudget.prototype, "take").mockResolvedValue(permit);
  });
}

/** Everything a connection can be given, with the page tools. */
export function pageToolsFixture() {
  unlimitedCalls();
  return mcpFixture(false, true, true, true, true, true, true, true, true, true, true);
}
export type McpFixture = ReturnType<typeof mcpFixture>;
