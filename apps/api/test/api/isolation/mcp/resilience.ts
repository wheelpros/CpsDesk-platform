import { expect, it } from "vitest";
import { withoutAuditInsert } from "../../support/mcp/audit-failure.repository";
import type { McpFixture } from "../../support/mcp/fixture";
import { replica } from "../../support/mcp/replica";
import { invoke } from "../../support/mcp/requests";

export function resilienceCases(fixture: McpFixture) {
  it("withholds identity on audit failure and recovers when storage returns", async () => {
    const { portal, tokens, first, user } = fixture();
    const { access_token } = await tokens();
    const call = () => invoke(first.fetch, access_token);
    const failed = await withoutAuditInsert(portal, call);
    expect(failed.status).toBe(500);
    expect(failed.headers.get("cache-control")).toBe("no-store");
    expect(failed.headers.get("content-type")).toContain("application/json");
    const text = await failed.text();
    expect(text.includes(access_token)).toBe(false);
    expect(text).not.toContain(user.name);
    expect(JSON.parse(text)).toStrictEqual({
      error: { code: "internal_error", message: "Something went wrong" },
    });
    expect((await call()).status).toBe(200);
  });
  it("refuses an otherwise valid token without Redis", async () => {
    const { portal, tokens, user } = fixture();
    const { access_token } = await tokens();
    const offline = await replica(portal);
    try {
      offline.disconnectOAuth();
      const response = await invoke(offline.fetch, access_token);
      expect(response.status).toBeGreaterThanOrEqual(500);
      expect(await response.text()).not.toContain(user.name);
    } finally {
      await offline.close();
    }
  });
  it("holds only three simultaneous leases per grant across replicas", async () => {
    const { portal, tokens, first } = fixture();
    const { access_token } = await tokens();
    let release!: () => void;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    let running = 0;
    const held = await replica(portal, async () => {
      running++;
      await gate;
    });
    const calls = Array.from({ length: 3 }, () => invoke(held.fetch, access_token));
    try {
      await expect.poll(() => running, { timeout: 5000 }).toBe(3);
      const limited = await invoke(first.fetch, access_token);
      expect(limited.status).toBe(429);
      expect(Number(limited.headers.get("retry-after"))).toBeGreaterThan(0);
      expect(Number(limited.headers.get("retry-after"))).toBeLessThanOrEqual(15);
    } finally {
      release();
      await Promise.allSettled(calls);
      await held.close();
    }
    expect((await invoke(first.fetch, access_token)).status).toBe(200);
  });
}
