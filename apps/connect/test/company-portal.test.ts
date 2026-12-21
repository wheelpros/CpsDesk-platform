import { Readable } from "node:stream";
import { expect, it, vi } from "vitest";
import { DocumentTransport } from "../../api/src/modules/oauth/cimd/transport.js";
import { startTestApp, hostOf, signIn } from "../../api/test/api/support/test-app.js";
import { replica } from "../../api/test/api/support/mcp/replica.js";
import { allowApps } from "../../api/test/api/support/mcp/policy.js";
import { authorize } from "../../api/test/api/support/mcp/oauth/authorization.js";
import { hostedDocuments } from "../../api/test/api/support/mcp/oauth/hosted-documents.js";
import { clients, origin } from "../src/profiles.js";
import { fixture, host } from "./fixture.js";

const gateway = fixture();

it("keeps company reads isolated through both OAuth legs and the real portal", async () => {
  const { web, login, registry, state, token } = gateway();
  const portal = await startTestApp({ pilot: "multi", redis: true, coreReads: true });
  portal.config.MCP_OAUTH_CIMD = true;
  portal.config.MCP_GATEWAY = true;
  const company = await replica(portal);
  const transport = vi
    .spyOn(DocumentTransport.prototype, "retrieve")
    .mockImplementation(async (id) => {
      const url = new URL(id);
      expect(url.origin).toBe(origin);
      const res = await web.inject({ url: url.pathname, headers: { host } });
      return { body: res.json(), ttl: 60 };
    });
  try {
    const tenants = ["acme", "beta"];
    for (const name of tenants) {
      await registry.manage(["add", "portal-" + name, hostOf(name), name]);
      await allowApps(portal, ["gateway-claude"], name, ["clients:read"]);
    }
    state.override = async (url, signal, post) => {
      if (url.href === clients.claude.id)
        return {
          body: Readable.from([JSON.stringify(hostedDocuments.Claude)]),
          type: "application/json",
          status: 200,
        };
      expect(tenants.map(hostOf)).toContain(url.hostname);
      const res = await company.fetch(url, {
        signal,
        ...(post && { method: "POST", body: post.body.toString(), headers: post.headers }),
      });
      return {
        status: res.status,
        type: res.headers.get("content-type") ?? "",
        body: Readable.from([Buffer.from(await res.arrayBuffer())]),
      };
    };
    state.approve = async (url) => {
      const cookie = await signIn(portal.app, url.hostname.split(".")[0]!);
      const result = await authorize(company.fetch, cookie, "allow", {
        issuer: url.origin,
        client: "Claude",
        authorizationUrl: url,
        clientId: url.searchParams.get("client_id")!,
        redirectUri: url.searchParams.get("redirect_uri")!,
        access: ["clients:read"],
      });
      expect(result.error).toBeNull();
      return result.code;
    };
    const a = await login("claude", hostOf("acme"));
    const b = await login("claude", hostOf("beta"));
    const call = async (access: string, name: string, args: object = {}) => {
      const version = "2026-07-28";
      return web.inject({
        url: "/mcp",
        method: "POST",
        headers: {
          host,
          authorization: "Bearer " + access,
          accept: "application/json, text/event-stream",
          "content-type": "application/json",
          "mcp-protocol-version": version,
          "mcp-method": "tools/call",
          "mcp-name": name,
        },
        payload: JSON.stringify({
          jsonrpc: "2.0",
          id: 1,
          method: "tools/call",
          params: {
            name,
            arguments: args,
            _meta: {
              "io.modelcontextprotocol/protocolVersion": version,
              "io.modelcontextprotocol/clientInfo": { name: "probe", version: "1" },
              "io.modelcontextprotocol/clientCapabilities": {},
            },
          },
        }),
      });
    };
    const first = async (access: string) => {
      const result = await call(access, "search_clients");
      expect(result.statusCode, result.body).toBe(200);
      return result.json().result.structuredContent.untrusted_content.items[0] as {
        name: string;
        id: string;
      };
    };
    const own = await first(a.access_token),
      other = await first(b.access_token);
    expect(own.id).not.toBe(other.id);
    for (const [access, visible, hidden] of [
      [a.access_token, own, other],
      [b.access_token, other, own],
    ] as const) {
      expect(
        (await call(access, "get_client_overview", { id: visible.id })).json().result
          .structuredContent.untrusted_content,
      ).toEqual({ name: visible.name });
      for (const id of [hidden.id, "malformed"]) {
        const denied = await call(access, "get_client_overview", { id });
        expect(denied.json().result).toMatchObject({
          isError: true,
          content: [{ text: "Not found" }],
        });
      }
    }
    const refreshed = await token({
      client_id: clients.claude.id,
      grant_type: "refresh_token",
      refresh_token: a.refresh_token,
    });
    expect(refreshed.statusCode, refreshed.body).toBe(200);
    expect(await first(refreshed.json().access_token)).toEqual(own);
    await allowApps(portal, [], "acme");
    expect((await call(refreshed.json().access_token, "whoami")).statusCode).toBe(401);
    expect(await first(b.access_token)).toEqual(other);
  } finally {
    transport.mockRestore();
    await company.close();
    await portal.close();
  }
});
