import { consentCases } from "./mcp/consent";
import { authorizationCases } from "./mcp/authorization";
import { transportCases } from "./mcp/transport";
import { connectionCases } from "./mcp/connections";
import { directorCases } from "./mcp/director";
import { grantsCases } from "./mcp/grants";
import { policyCases } from "./mcp/policy";
import { caller } from "../support/people";
import { it, expect } from "vitest";
import { authorize } from "../support/mcp/oauth/authorization";
import { hostOf, signIn } from "../support/test-app";
import { issuer, resource } from "../support/mcp/oauth/issuer";
import { invoke } from "../support/mcp/requests";
import { mcpFixture, type Rpc } from "../support/mcp/fixture";

const fixture = mcpFixture();
authorizationCases(fixture);
consentCases(fixture);
transportCases(fixture);
grantsCases(fixture);
connectionCases(fixture);
policyCases(fixture);
directorCases(fixture);
it("isolates discovery and rejects cookies as bearer credentials", async () => {
  const { first, second, cookie } = fixture();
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

it("checks the live identity on both replicas and denies cross-agency calls", async () => {
  const { first, second, cookie, user, tokens } = fixture();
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

it("rejects client accounts and requires a local sign-in for a foreign session", async () => {
  const { first, portal } = fixture();
  const client = await signIn(portal.app, "demo", undefined, "client@acme.test");
  await expect(authorize(first.fetch, client)).rejects.toThrow(/interaction \(403\)/);
  const foreign = await signIn(portal.app, "beta");
  await expect(authorize(first.fetch, foreign)).rejects.toThrow(/interaction \(302\)/);
});

it("serves both metadata documents through the full app only on demo", async () => {
  const { portal } = fixture();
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
  const { first, portal } = fixture();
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
