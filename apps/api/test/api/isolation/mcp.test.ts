import { caller, signInAs } from "../support/people";
import { beforeAll, afterAll, it, expect } from "vitest";
import { Client, StreamableHTTPClientTransport } from "@modelcontextprotocol/client";
import { approvedCode, authorize } from "../support/mcp/oauth/authorization";
import { hostOf, signIn, startTestApp, type TestApp } from "../support/test-app";
import { issuer, clientId, resource } from "../support/mcp/oauth/issuer";
import { replica } from "../support/mcp/replica";
import { exchange, invoke } from "../support/mcp/requests";

let portal: TestApp;
let first: Awaited<ReturnType<typeof replica>>;
let second: typeof first;

type Pair = { access_token: string; refresh_token: string; error_description?: string };
type Rpc = { result?: { tools: unknown; structuredContent: unknown }; error?: { message: string } };
let cookie: string;
let user: { id: string; name: string };

beforeAll(async () => {
  portal = await startTestApp({ redis: true, pilot: true });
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

async function tokens(session = cookie) {
  const reply = await exchange(second.fetch, await approvedCode(first.fetch, session));
  const body = (await reply.json()) as Pair;
  expect(reply.status, body.error_description).toBe(200);
  expect(body.refresh_token).toBeTruthy();
  return body;
}

it("isolates discovery and rejects cookies as bearer credentials", async () => {
  expect(await (await first.fetch("/.well-known/oauth-authorization-server")).json()).toMatchObject(
    { issuer },
  );
  const path = "/.well-known/oauth-protected-resource/api/mcp";
  expect(await (await first.fetch(path)).json()).toMatchObject({ resource });
  expect((await first.fetch("/api/mcp")).status).toBe(405);
  for (const host of ["beta", "unknown"]) {
    expect((await first.fetch("https://" + hostOf(host) + "/api/mcp")).status).toBe(404);
    expect((await first.fetch("https://" + hostOf(host) + path)).status).toBe(404);
    expect((await invoke(second.fetch, "", { host })).status).toBe(404);
  }
  const reply = await invoke(first.fetch, "", { headers: { cookie } });
  expect(reply.status).toBe(401);
  expect(reply.headers.get("www-authenticate")).toContain(path);
});

it("binds codes to PKCE and the callback", async () => {
  const invalidParameters: Record<string, string>[] = [
    { code_verifier: "x".repeat(43) },
    { resource: "https://beta.cpsdesk.test/api/mcp" },
    { redirect_uri: "https://other.test" },
  ];
  for (const invalid of invalidParameters) {
    const code = await approvedCode(first.fetch, cookie);
    expect((await exchange(second.fetch, { ...code, ...invalid })).status).toBe(400);
  }
});

it("checks the live identity on both replicas and denies cross-agency calls", async () => {
  const { access_token: token } = await tokens();
  expect((await invoke(second.fetch, token, { host: "beta" })).status).toBe(404);
  expect(
    (await invoke(second.fetch, token, { headers: { origin: "https://beta.cpsdesk.test" } }))
      .status,
  ).toBe(403);
  const list = (await (await invoke(first.fetch, token, { method: "tools/list" })).json()) as Rpc;
  expect(list.result?.tools, list.error?.message).toMatchObject([{ name: "whoami" }]);
  const reply = (await (await invoke(second.fetch, token, { headers: { cookie } })).json()) as Rpc;
  expect(reply.result?.structuredContent, reply.error?.message).toEqual({
    agency: expect.any(String),
    displayName: user.name,
    capabilities: ["whoami"],
  });
});

it("supports a stateless SDK client", async () => {
  const { access_token } = await tokens();
  const client = new Client({ name: "probe", version: "1" });
  const transport = new StreamableHTTPClientTransport(new URL(resource), {
    requestInit: { headers: { authorization: "Bearer " + access_token } },
    fetch: first.fetch,
  });
  try {
    await client.connect(transport);
    expect((await client.listTools()).tools.map((t) => t.name)).toEqual(["whoami"]);
    expect(
      (await client.callTool({ name: "whoami", arguments: {} })).structuredContent,
    ).toMatchObject({ displayName: user.name });
  } finally {
    await client.close();
  }
});

it("rotates refresh tokens and denies access after replay", async () => {
  const { refresh_token } = await tokens();
  const payload = { grant_type: "refresh_token", refresh_token };
  const next = (await (await exchange(second.fetch, payload)).json()) as Pair;
  expect(next.refresh_token).toBeTruthy();
  expect(next.refresh_token).not.toEqual(refresh_token);
  expect((await exchange(first.fetch, payload)).status).toBe(400);
  expect((await invoke(second.fetch, next.access_token)).status).toBe(401);
});

it("revokes a bearer on the next call", async () => {
  const { access_token: token, refresh_token } = await tokens();
  const reply = await first.fetch("/api/oauth/revoke", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ token, client_id: clientId }),
  });
  expect(reply.status).toBe(200);
  expect((await invoke(second.fetch, token)).status).toBe(401);
  expect(
    (await exchange(second.fetch, { grant_type: "refresh_token", refresh_token })).status,
  ).toBe(400);
});

it("returns state and issuer but no code on denial", async () => {
  expect(await authorize(first.fetch, cookie, "deny")).toMatchObject({
    error: "access_denied",
    code: "",
  });
});

it("allows a code exchange only once across replicas", async () => {
  const code = await approvedCode(first.fetch, cookie);
  const replies = await Promise.all([exchange(first.fetch, code), exchange(second.fetch, code)]);
  expect(replies.map((r) => r.status).sort()).toEqual([200, 400]);
});

it("rejects a client or a session from another agency at the interaction", async () => {
  for (const session of [
    await signIn(portal.app, "demo", undefined, "client@acme.test"),
    await signIn(portal.app, "beta"),
  ]) {
    await expect(authorize(first.fetch, session)).rejects.toThrow(/interaction \(40[13]\)/);
  }
});

it("uses the bearer identity even with a Director cookie and blocks deactivated staff", async () => {
  const admin = await signInAs(portal.app, "admin", "demo");
  const call = caller(portal.app, "demo");
  const { id, name } = (await call(admin, "GET", "/api/auth/me")).json();
  const { access_token, refresh_token } = await tokens(admin);
  const reply = await (await invoke(first.fetch, access_token, { headers: { cookie } })).json();
  expect(reply).toMatchObject({ result: { structuredContent: { displayName: name } } });
  const off = await call(cookie, "PUT", "/api/settings/staff/" + id + "/active", { active: false });
  expect(off.json().status).toBe("deactivated");
  expect((await invoke(second.fetch, access_token)).status).toBe(401);
  await call(cookie, "PUT", "/api/settings/staff/" + id + "/active", { active: true });
  expect((await invoke(first.fetch, access_token)).status).toBe(401);
  expect((await exchange(first.fetch, { grant_type: "refresh_token", refresh_token })).status).toBe(
    400,
  );
});

it("propagates a dropped HTTPS call to the SDK tool and cleans up", async () => {
  const { access_token } = await tokens();
  const controller = new AbortController();
  let cancelled = false;
  const slow = await replica(portal, async (signal) => {
    controller.abort();
    await new Promise<void>((resolve) => {
      const timer = setTimeout(resolve, 2000);
      signal.addEventListener(
        "abort",
        () => {
          cancelled = true;
          clearTimeout(timer);
          resolve();
        },
        { once: true },
      );
    });
  });
  try {
    await expect(
      invoke(slow.fetch, access_token, { signal: controller.signal }),
    ).rejects.toMatchObject({ name: "AbortError" });
    await expect.poll(() => cancelled, { timeout: 3000 }).toBe(true);
  } finally {
    await slow.close();
  }
});

it("rejects unrecognized arguments without disclosing the identity", async () => {
  const { access_token } = await tokens();
  const result = (await (
    await invoke(first.fetch, access_token, { args: { agency: "beta" } })
  ).json()) as Rpc;
  expect(result.result?.structuredContent).toBeUndefined();
  expect(result.error ?? result.result).toBeDefined();
  expect(JSON.stringify(result)).not.toContain(user.name);
});

it("serves both metadata documents through the full app only on demo", async () => {
  for (const path of [
    "/.well-known/oauth-authorization-server",
    "/.well-known/oauth-protected-resource/api/mcp",
    "/.well-known/oauth-protected-resource",
  ]) {
    const response = await portal.app.inject({ url: path, headers: { host: hostOf("demo") } });
    expect(response.statusCode).toBe(200);
    expect(
      (await portal.app.inject({ url: path, headers: { host: hostOf("beta") } })).statusCode,
    ).toBe(404);
  }
});

it("keeps all OAuth endpoints on the resolved demo tenant", async () => {
  for (const path of [
    "/api/oauth/authorize",
    "/api/oauth/authorize/invalid",
    "/api/oauth/connect/invalid",
  ]) {
    expect((await first.fetch("https://beta.cpsdesk.test" + path)).status).toBe(404);
  }
  for (const path of ["/api/oauth/token", "/api/oauth/revoke"]) {
    expect(
      (
        await first.fetch("https://beta.cpsdesk.test" + path, {
          method: "POST",
          headers: { "content-type": "application/x-www-form-urlencoded" },
          body: "client_id=cpsdesk-chatgpt",
        })
      ).status,
    ).toBe(404);
  }
  const beta = await signIn(portal.app, "beta");
  const res = await caller(portal.app, "beta")(beta, "POST", "/api/oauth/connect/invalid", {
    ticket: "t".repeat(43),
    decision: "allow",
  });
  expect(res.statusCode).toBe(404);
});

it("will not direct a user to an unregistered callback", async () => {
  const query = new URLSearchParams({
    client_id: clientId,
    redirect_uri: "https://unknown.test/callback",
    resource,
    scope: "whoami",
    response_type: "code",
  });
  const response = await first.fetch("/api/oauth/authorize?" + query);
  expect(response.status).toBe(400);
  expect(response.headers.has("location")).toBe(false);
});

it("requires the same browser session and a same-origin consent decision", async () => {
  const replacement = await signIn(portal.app, "demo");
  for (const mode of ["session", "origin"]) {
    await expect(
      authorize(async (url, init) => {
        if (init?.method !== "POST") return first.fetch(url, init);
        const headers = new Headers(init.headers);
        if (mode === "session")
          headers.set("cookie", headers.get("cookie")!.replace(cookie, replacement));
        else headers.delete("origin");
        return first.fetch(url, { ...init, headers });
      }, cookie),
    ).rejects.toThrow(/\(403\)/);
  }
});
