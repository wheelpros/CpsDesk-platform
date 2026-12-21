import { Redis } from "ioredis";
import { expect, it } from "vitest";
import { server } from "../src/server.js";
import { host } from "../src/testing/gateway.js";
import { fixture } from "./fixture.js";

const context = fixture();
const visit = (url: string, remoteAddress: string) =>
  context().web.inject({ url, headers: { host }, remoteAddress });
async function spend(urls: string[], count: number, address: string) {
  const visits = Array.from({ length: count }, (_, i) => visit(urls[i % urls.length]!, address));
  return new Set((await Promise.all(visits)).map((response) => response.statusCode));
}

it.each([
  { group: "OAuth", urls: ["/oauth/claude.json", "/oauth/chatgpt.json"], limit: 90, status: 200 },
  {
    group: "public",
    urls: ["/", "/.well-known/oauth-authorization-server"],
    limit: 180,
    status: 200,
  },
  { group: "MCP", urls: ["/mcp"], limit: 300, status: 401 },
])("shares $limit $group requests a minute per address", async ({ group, urls, limit, status }) => {
  const address = "198.51.100." + limit / 10;
  expect(await spend(urls, limit, address)).toEqual(new Set([status]));
  for (const url of urls) {
    const limited = await visit(url, address);
    expect(limited.statusCode).toBe(429);
    expect(limited.json()).toEqual({ error: "rate_limited" });
    expect(Number(limited.headers["retry-after"])).toBeGreaterThan(0);
    expect(Number(limited.headers["retry-after"])).toBeLessThanOrEqual(60);
  }
  expect((await visit(urls[0]!, "192.0.2.1")).statusCode).toBe(status);
  const other = group === "public" ? "/oauth/claude.json" : "/";
  expect((await visit(other, address)).statusCode).toBe(200);
});

it("counts the sign-in form and token endpoint in the OAuth budget", async () => {
  const { web } = context();
  const address = "198.51.100.200";
  await spend(["/oauth/claude.json"], 90, address);
  expect((await visit("/oauth/authorize", address)).statusCode).toBe(429);
  for (const url of ["/oauth/company", "/oauth/token", "/oauth/revoke"]) {
    const limited = await web.inject({
      url,
      method: "POST",
      headers: { host, "content-type": "application/x-www-form-urlencoded" },
      remoteAddress: address,
    });
    expect(limited.statusCode).toBe(429);
  }
});

it("never limits health checks or the stylesheet", async () => {
  expect(await spend(["/health", "/connect.css"], 400, "198.51.100.201")).toEqual(new Set([200]));
});

it("refuses requests while the counters are unavailable", async () => {
  const { pool, key } = context();
  const offline = new Redis({ lazyConnect: true, enableOfflineQueue: false });
  const web = server({ pool, redis: offline, key });
  try {
    const response = await web.inject({ url: "/", headers: { host } });
    expect(response.statusCode).toBe(503);
  } finally {
    await web.close();
    offline.disconnect();
  }
});
