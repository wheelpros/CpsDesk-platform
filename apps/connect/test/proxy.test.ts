import { Readable } from "node:stream";
import { expect, it, vi, afterEach } from "vitest";
import { host } from "../src/testing/gateway.js";
import { fixture } from "./fixture.js";
import { allowed } from "../src/rate.js";
import { origin } from "../src/oauth/profiles.js";

const context = fixture();
const body =
  '{ "jsonrpc": "2.0", "method": "tools/call", "id": 42, "params": {"name":"whoami","arguments":{}} }';
const invoke = (token: string, extra = {}) =>
  context().web.inject({
    url: "/mcp",
    method: "POST",
    payload: body,
    headers: {
      host,
      "content-type": "application/json",
      authorization: "Bearer " + token,
      "mcp-name": "whoami",
      ...extra,
    },
  });
afterEach(() => {
  context().state.override = undefined;
  vi.restoreAllMocks();
});

it("advertises the shared resource and checks both stores", async () => {
  const { web } = context();
  const health = await web.inject("/health");
  expect(health.statusCode).toBe(200);
  const response = await invoke("invalid");
  expect(response.statusCode).toBe(401);
  expect(response.headers["www-authenticate"]).toContain(
    origin + "/.well-known/oauth-protected-resource/mcp",
  );
});
it("routes by grant even with a forged company header and refuses a portal token", async () => {
  const { login, registry } = context();
  const a = await login("claude", "alpha.example");
  const b = await login("claude", "beta.example");
  expect(
    (
      await invoke(a.access_token, {
        "x-forwarded-host": "beta.example",
        "x-company": "beta.example",
      })
    ).json(),
  ).toEqual({ company: "alpha.example" });
  expect((await invoke(b.access_token)).json()).toEqual({ company: "beta.example" });
  expect((await invoke("portal-alpha.example")).statusCode).toBe(401);
  await registry.manage(["disable", "beta"]);
  expect((await invoke(b.access_token)).statusCode).toBe(401);
  expect((await invoke(a.access_token)).statusCode).toBe(200);
  await registry.manage(["enable", "beta"]);
});
it("relays MCP bytes and SSE without cookies or a retry and logs no payload", async () => {
  const { login, state } = context();
  const a = await login("chatgpt", "alpha.example");
  const logs = vi.spyOn(console, "info").mockImplementation(() => {});
  const event = 'data: {"private":"fixture"}\n\n';
  let count = 0;
  state.override = async (url, _signal, post) => {
    count++;
    expect(url.href).toBe("https://alpha.example/api/mcp");
    expect(post?.body.toString()).toBe(body);
    expect(post?.headers).toEqual({
      "mcp-name": "whoami",
      "content-type": "application/json",
      authorization: "Bearer portal-alpha.example",
      "mcp-protocol-version": "2026-07-28",
    });
    return { status: 200, type: "text/event-stream", body: Readable.from([event]) };
  };
  const response = await invoke(a.access_token, {
    cookie: "session=secret",
    "mcp-protocol-version": "2026-07-28",
  });
  expect(response.body).toBe(event);
  expect(count).toBe(1);
  expect(JSON.stringify(logs.mock.calls)).not.toMatch(/private|secret|portal-alpha|arguments/);
});
it("limits each scope independently with expiring counters", async () => {
  const { redis } = context();
  expect(await allowed(redis, "test", "a", 1)).toBe(true);
  expect(await allowed(redis, "test", "a", 1)).toBe(false);
  expect(await allowed(redis, "test", "b", 1)).toBe(true);
});
