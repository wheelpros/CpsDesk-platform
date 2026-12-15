import { monitorEventLoopDelay } from "node:perf_hooks";
import { describe, expect, it } from "vitest";
import { mcpFixture } from "../support/mcp/fixture";
import { invoke } from "../support/mcp/requests";

function distribution(values: number[]) {
  values.sort((a, b) => a - b);
  const percentile = (q: number) => Number(values[Math.ceil(values.length * q) - 1]!.toFixed(2));
  return {
    samples: values.length,
    p50: percentile(0.5),
    p95: percentile(0.95),
    p99: percentile(0.99),
  };
}

// Opt in explicitly. The fixture only connects to loopback HTTPS and disposable containers.
describe.runIf(process.env.MCP_LOCAL_CAPACITY === "1")("MCP local capacity", () => {
  const fixture = mcpFixture();
  it("compares the same portal replica alone and during two concurrent whoami calls", async () => {
    const { first, second, cookie, tokens } = fixture();
    const left = await tokens();
    const right = await tokens();
    const browser = () => first.fetch("/api/auth/me", { headers: { cookie } });
    const baseline: number[] = [],
      mixed: number[] = [],
      tools: number[] = [];
    async function measure(samples: number[], send: () => Promise<Response>) {
      const start = performance.now();
      const response = await send();
      samples.push(performance.now() - start);
      expect(response.status).toBe(200);
      if (samples === tools)
        expect(await response.json()).toHaveProperty("result.structuredContent");
    }
    expect((await browser()).status).toBe(200);
    const delay = monitorEventLoopDelay({ resolution: 10 });
    const rss = process.memoryUsage.rss();
    delay.enable();
    try {
      for (let i = 0; i < 30; i++) await measure(baseline, browser);
      const start = performance.now();
      for (let i = 0; i < 30; i++)
        await Promise.all([
          measure(mixed, browser),
          measure(tools, () => invoke(first.fetch, left.access_token)),
          measure(tools, () => invoke(second.fetch, right.access_token)),
        ]);
      const seconds = (performance.now() - start) / 1000;
      console.info({
        baselineMs: distribution(baseline),
        mixedMs: distribution(mixed),
        toolsMs: distribution(tools),
        mixedRequestsPerSecond: Math.round((mixed.length + tools.length) / seconds),
        loopDelayP99Ms: Math.round(delay.percentile(99) / 1e6),
        rssDeltaMiB: Math.round((process.memoryUsage.rss() - rss) / 2 ** 20),
      });
      expect((await invoke(second.fetch, left.access_token)).status).toBe(429);
      expect((await browser()).status).toBe(200);
    } finally {
      delay.disable();
    }
  });
});
