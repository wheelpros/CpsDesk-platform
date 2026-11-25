import type { NestFastifyApplication } from "@nestjs/platform-fastify";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../../../src/app";
import { hostOf, startTestApp, type TestApp } from "../support/test-app";

const LIMIT = 5;

let testApp: TestApp;
let secondInstance: NestFastifyApplication;

beforeAll(async () => {
  testApp = await startTestApp({ redis: true, rateLimitPerMinute: LIMIT });
  // A second API process on the same Redis, as behind a load balancer.
  secondInstance = await createApp(testApp.config);
}, 180_000);

afterAll(async () => {
  await secondInstance?.close();
  await testApp?.close();
});

const get = (app: NestFastifyApplication, ip: string) =>
  app.inject({
    method: "GET",
    url: "/api/agency",
    headers: { host: hostOf("acme") },
    remoteAddress: ip,
  });

describe("security headers", () => {
  it("lock the API's JSON down", async () => {
    const res = await get(testApp.app, "10.0.0.1");
    expect(res.headers["content-security-policy"]).toContain("default-src 'none'");
    expect(res.headers["content-security-policy"]).toContain("frame-ancestors 'none'");
    expect(res.headers["x-content-type-options"]).toBe("nosniff");
    expect(res.headers["cross-origin-resource-policy"]).toBe("same-origin");
    expect(res.headers["x-powered-by"]).toBeUndefined();
  });
});

describe("rate limits", () => {
  it("are shared by every API instance through Redis", async () => {
    const ip = "10.0.0.2";
    const statuses: number[] = [];
    for (let i = 0; i < LIMIT + 1; i++) {
      const instance = i % 2 === 0 ? testApp.app : secondInstance;
      statuses.push((await get(instance, ip)).statusCode);
    }
    expect(statuses.slice(0, LIMIT).every((s) => s === 200)).toBe(true);
    expect(statuses[LIMIT]).toBe(429);
  });

  it("answer in the API's error shape and say when to retry", async () => {
    const ip = "10.0.0.3";
    for (let i = 0; i < LIMIT; i++) await get(testApp.app, ip);
    const res = await get(testApp.app, ip);
    expect(res.statusCode).toBe(429);
    expect(res.json().error.code).toBe("too_many_requests");
    expect(res.headers["retry-after"]).toBeDefined();
  });

  it("count each client address separately", async () => {
    const res = await get(testApp.app, "10.0.0.4");
    expect(res.statusCode).toBe(200);
  });
});
