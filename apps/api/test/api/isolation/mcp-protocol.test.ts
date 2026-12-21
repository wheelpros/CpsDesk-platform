import { expect, it } from "vitest";
import { z } from "zod";
import { whoamiOutput } from "@cpsdesk/contracts";
import { mcpFixture } from "../support/mcp/fixture";
import { authorizationRequest } from "../support/mcp/oauth/authorization";
import { issuer } from "../support/mcp/oauth/issuer";
import { invoke } from "../support/mcp/requests";

const fixture = mcpFixture();

it("discovers the modern protocol and advertises only the read-only identity tool", async () => {
  const { first, second, tokens, user } = fixture();
  const { access_token } = await tokens();
  const discover = await invoke(first.fetch, access_token, { method: "server/discover" });
  expect(discover.status).toBe(200);
  expect(discover.headers.has("mcp-session-id")).toBe(false);
  expect(await discover.json()).toMatchObject({
    result: {
      supportedVersions: expect.arrayContaining(["2026-07-28"]),
      capabilities: { tools: {} },
    },
  });
  const list = await invoke(second.fetch, access_token, { method: "tools/list" });
  expect(await list.json()).toMatchObject({
    result: {
      tools: [
        {
          name: "whoami",
          title: "Show my account and access",
          annotations: { readOnlyHint: true, destructiveHint: false, openWorldHint: false },
        },
      ],
    },
  });
  const identity = { agency: "Acme Agency", displayName: user.name, capabilities: ["whoami"] };
  const call = await invoke(first.fetch, access_token);
  expect(call.status).toBe(200);
  expect(call.headers.get("cache-control")).toBe("no-store");
  expect(call.headers.get("content-type")).toContain("application/json");
  const body = await call.json();
  expect(body).not.toHaveProperty("error");
  const { result } = z
    .object({
      result: z.object({
        structuredContent: whoamiOutput,
        content: z.tuple([z.object({ type: z.literal("text"), text: z.string() })]),
      }),
    })
    .parse(body);
  expect(result.structuredContent).toEqual(identity);
  expect(JSON.parse(result.content[0].text)).toStrictEqual(identity);
});

it("challenges missing and invalid bearer credentials without accepting a portal cookie", async () => {
  const { first, cookie } = fixture();
  for (const token of ["", "invalid-test-credential"]) {
    const reply = await invoke(first.fetch, token, { headers: { cookie } });
    expect(reply.status).toBe(401);
    expect(reply.headers.get("cache-control")).toBe("no-store");
    expect(reply.headers.get("www-authenticate")).toBe(
      `Bearer resource_metadata="${issuer}/.well-known/oauth-protected-resource/api/mcp", scope="whoami"`,
    );
    expect(await reply.text()).toBe("");
  }
});

async function legacyResult(reply: Response): Promise<unknown> {
  expect(reply.status).toBe(200);
  expect(reply.headers.get("content-type")).toContain("text/event-stream");
  const data = (await reply.text()).split(/\r?\n/).filter((line) => line.startsWith("data:"));
  expect(data.length).toBe(1);
  return JSON.parse(data[0]!.slice(5));
}

it("negotiates legacy stateless SSE over HTTPS and switches replicas between messages", async () => {
  const { first, second, tokens, user } = fixture();
  const { access_token } = await tokens(undefined, "Claude");
  const version = "2025-11-25";
  const send = (server: typeof first, method: string, params: object, id?: number) =>
    server.fetch("/api/mcp", {
      method: "POST",
      headers: {
        authorization: "Bearer " + access_token,
        accept: "application/json, text/event-stream",
        "content-type": "application/json",
        ...(method !== "initialize" && { "mcp-protocol-version": version }),
      },
      body: JSON.stringify({ jsonrpc: "2.0", id, method, params }),
    });
  const init = await send(
    first,
    "initialize",
    {
      protocolVersion: version,
      clientInfo: { name: "legacy", version: "1" },
      capabilities: {},
    },
    1,
  );
  expect(init.headers.has("mcp-session-id")).toBe(false);
  expect(await legacyResult(init)).toMatchObject({
    id: 1,
    result: { protocolVersion: version, capabilities: { tools: {} } },
  });
  expect((await send(second, "notifications/initialized", {})).status).toBe(202);
  expect(await legacyResult(await send(first, "tools/list", {}, 2))).toMatchObject({
    id: 2,
    result: { tools: [{ name: "whoami" }] },
  });
  const call = await send(second, "tools/call", { name: "whoami", arguments: {} }, 3);
  expect(await legacyResult(call)).toHaveProperty("result.structuredContent", {
    displayName: user.name,
    agency: "Acme Agency",
    capabilities: ["whoami"],
  });
});

it("rejects mismatched routing headers and unknown modern versions without identity data", async () => {
  const { first, tokens, user } = fixture();
  const { access_token } = await tokens();
  for (const [options, code] of [
    [{ headers: { "mcp-name": "different" } }, -32020],
    [{ version: "2099-01-01" }, -32022],
  ] as const) {
    const reply = await invoke(first.fetch, access_token, options);
    expect(reply.status).toBe(400);
    const body = await reply.json();
    expect(body).toMatchObject({ error: { code } });
    expect(body).not.toHaveProperty("result");
    expect(JSON.stringify(body)).not.toContain(user.name);
  }
});

it.each(["missing", "plain", "scope", "resource"])(
  "refuses invalid authorization before consent (%s)",
  async (mode) => {
    const { first } = fixture();
    const { url, state, redirect_uri } = authorizationRequest("ChatGPT");
    if (mode === "missing") url.searchParams.delete("code_challenge");
    if (mode === "plain") url.searchParams.set("code_challenge_method", "plain");
    if (mode === "scope") url.searchParams.set("scope", "unapproved");
    if (mode === "resource") url.searchParams.set("resource", issuer + "/api/mcp/");
    const response = await first.fetch(url);
    const location = response.headers.get("location");
    if (!location) {
      expect(response.status).toBe(400);
      return;
    }
    const target = new URL(location, issuer);
    if (mode === "scope" && target.origin === issuer) {
      expect(target.pathname.startsWith("/api/oauth/connect/")).toBe(true);
      const cookies = response.headers.getSetCookie().map((value) => value.split(";")[0]);
      const cookie = [fixture().cookie, ...cookies].join("; ");
      const interaction = await first.fetch(target, { headers: { cookie } });
      expect(interaction.status).toBe(403);
      expect(await interaction.text()).not.toContain('name="ticket"');
      return;
    }
    expect(target.origin + target.pathname === redirect_uri).toBe(true);
    expect(target.searchParams.get("state") === state).toBe(true);
    expect(target.searchParams.get("iss")).toBe(issuer);
    expect(target.searchParams.has("code")).toBe(false);
    expect(target.searchParams.has("error")).toBe(true);
  },
);

it("rejects malformed JSON and non-form exchanges without returning credentials", async () => {
  const { first, tokens, user } = fixture();
  const { access_token } = await tokens();
  for (const [path, body] of [
    ["/api/mcp", "{"],
    ["/api/oauth/token", "{}"],
  ] as const) {
    const response = await first.fetch(path, {
      method: "POST",
      headers: { authorization: "Bearer " + access_token, "content-type": "application/json" },
      body,
    });
    expect(response.status).toBe(400);
    const text = await response.text();
    expect(text.includes(access_token)).toBe(false);
    expect(text).not.toContain(user.name);
  }
});
