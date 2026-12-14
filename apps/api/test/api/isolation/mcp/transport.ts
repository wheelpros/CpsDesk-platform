import { it, expect } from "vitest";
import { Client, StreamableHTTPClientTransport } from "@modelcontextprotocol/client";
import { resource } from "../../support/mcp/oauth/issuer";
import { replica } from "../../support/mcp/replica";
import { invoke } from "../../support/mcp/requests";
import { type McpFixture, type Rpc } from "../../support/mcp/fixture";

export function transportCases(fixture: McpFixture) {
  it("supports a stateless SDK client", async () => {
    const { first, user, tokens } = fixture();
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

  it("propagates a dropped HTTPS call to the SDK tool and cleans up", async () => {
    const { portal, tokens } = fixture();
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

  it("aborts slow tools at the transport deadline", async () => {
    const { portal, tokens } = fixture();
    const { access_token } = await tokens();
    const slow = await replica(
      portal,
      (signal) =>
        new Promise<void>((resolve) => {
          signal.addEventListener("abort", () => resolve(), { once: true });
        }),
    );
    try {
      const response = await invoke(slow.fetch, access_token);
      expect(response.status).toBe(504);
      expect(await response.json()).toEqual({});
    } finally {
      await slow.close();
    }
  }, 30000);

  it("refuses a staff read even when called directly by name", async () => {
    const { first, tokens } = fixture();
    const { access_token } = await tokens();
    const reply = await invoke(first.fetch, access_token, { name: "search_clients" });
    const rpc = (await reply.json()) as Rpc;
    expect(rpc.result?.structuredContent).toBeUndefined();
    expect(rpc.error ?? rpc.result?.isError).toBeTruthy();
  });

  it("rejects unrecognized arguments without disclosing the identity", async () => {
    const { first, user, tokens } = fixture();
    const { access_token } = await tokens();
    const result = (await (
      await invoke(first.fetch, access_token, { args: { agency: "beta" } })
    ).json()) as Rpc;
    expect(result.result?.structuredContent).toBeUndefined();
    if (result.error) expect(result.error.code).toBe(-32602);
    else expect(result.result?.isError).toBe(true);
    expect(JSON.stringify(result)).not.toContain(user.name);
  });
}
