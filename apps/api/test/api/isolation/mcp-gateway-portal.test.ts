import {
  CORE_SCOPES,
  WRITE_SCOPES,
  coreReadAreas,
  personalAreas,
  type AccessScope,
} from "@cpsdesk/contracts";
import { z } from "zod";
import { Readable } from "node:stream";
import { beforeAll, afterAll, expect, it, vi } from "vitest";
import type { Gateway } from "@cpsdesk/connect/testing" with { "resolution-mode": "import" };
import { DocumentTransport } from "../../../src/modules/oauth/cimd/transport";
import { startTestApp, hostOf, signIn } from "../support/test-app";
import { replica } from "../support/mcp/replica";
import { allowApps } from "../support/mcp/policy";
import { authorize } from "../support/mcp/oauth/authorization";
import { hostedDocuments } from "../support/mcp/oauth/hosted-documents";

let gateway: Gateway;
let portal: Awaited<ReturnType<typeof startTestApp>>;
let company: Awaited<ReturnType<typeof replica>>;
beforeAll(async () => {
  portal = await startTestApp({ pilot: "multi", redis: true, coreReads: true, changes: true });
  portal.config.MCP_OAUTH_CIMD = true;
  portal.config.MCP_GATEWAY = true;
  company = await replica(portal);
  const { startGateway } = await import("@cpsdesk/connect/testing");
  gateway = await startGateway();
});
afterAll(async () => {
  await gateway?.close();
  await company?.close();
  await portal?.close();
});

it("keeps company reads isolated through both OAuth legs and the real portal", async () => {
  const { clients, host, origin } = await import("@cpsdesk/connect/testing");
  const { web, login, registry, state, token } = gateway;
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
    const full: AccessScope[] = [...CORE_SCOPES, ...WRITE_SCOPES];
    const access = (name: string): AccessScope[] => (name === "acme" ? full : ["clients:read"]);
    for (const name of tenants) {
      await registry.manage(["add", "portal-" + name, hostOf(name), name]);
      await allowApps(
        portal,
        [name === "acme" ? "gateway-claude" : "gateway-chatgpt"],
        name,
        access(name),
      );
    }
    state.override = async (url, signal, post) => {
      if (url.href === clients.claude.id || url.href === clients.chatgpt.id)
        return {
          body: Readable.from([
            JSON.stringify(
              url.href === clients.claude.id ? hostedDocuments.Claude : hostedDocuments.ChatGPT,
            ),
          ]),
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
      const tenant = url.hostname.split(".")[0]!;
      // The gateway offers every area, and asks only for the ones this portal has switched on.
      expect(url.searchParams.get("scope")!.split(" ")).toEqual(["whoami", ...full]);
      const cookie = await signIn(portal.app, tenant);
      const result = await authorize(company.fetch, cookie, "allow", {
        issuer: url.origin,
        client: tenant === "acme" ? "Claude" : "ChatGPT",
        authorizationUrl: url,
        clientId: url.searchParams.get("client_id")!,
        redirectUri: url.searchParams.get("redirect_uri")!,
        access: access(tenant),
      });
      expect(result.error).toBeNull();
      return result.code;
    };
    const a = await login("claude", hostOf("acme"));
    const b = await login("chatgpt", hostOf("beta"));
    const call = async (access: string, name?: string, args: object = {}) => {
      const version = "2026-07-28";
      const method = name ? "tools/call" : "tools/list";
      return web.inject({
        url: "/mcp",
        method: "POST",
        headers: {
          host,
          authorization: "Bearer " + access,
          accept: "application/json, text/event-stream",
          "content-type": "application/json",
          "mcp-protocol-version": version,
          "mcp-method": method,
          ...(name && { "mcp-name": name }),
        },
        payload: JSON.stringify({
          jsonrpc: "2.0",
          id: 1,
          method,
          params: {
            ...(name && { name, arguments: args }),
            _meta: {
              "io.modelcontextprotocol/protocolVersion": version,
              "io.modelcontextprotocol/clientInfo": { name: "probe", version: "1" },
              "io.modelcontextprotocol/clientCapabilities": {},
            },
          },
        }),
      });
    };
    const listed = async (access: string) => {
      const result = await call(access);
      expect(result.statusCode).toBe(200);
      const tools = z
        .array(
          z.object({
            name: z.string(),
            title: z.string().trim().min(1),
            annotations: z.object({
              readOnlyHint: z.boolean(),
              destructiveHint: z.boolean(),
              openWorldHint: z.boolean(),
            }),
          }),
        )
        .parse(result.json().result.tools);
      return tools.map((t) => t.name).sort();
    };
    const proposed = [
      "whoami",
      ...Object.keys(coreReadAreas),
      ...Object.keys(personalAreas),
      "confirm_change",
    ].sort();
    expect(proposed).toHaveLength(37);
    expect(await listed(a.access_token)).toEqual(proposed);
    expect(await listed(b.access_token)).toEqual([
      "get_client_overview",
      "get_client_team",
      "search_clients",
      "whoami",
    ]);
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
  }
});
