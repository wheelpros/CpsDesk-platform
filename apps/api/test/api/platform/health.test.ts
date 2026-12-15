import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { HealthRepository } from "../../../src/modules/health/health.repository";
import { startTestApp, type TestApp } from "../support/test-app";

let testApp: TestApp;

beforeAll(async () => {
  testApp = await startTestApp();
}, 120_000);
afterAll(() => testApp?.close());

const get = (url: string) => testApp.app.inject({ method: "GET", url });

it("is ready while the database answers", async () => {
  const ready = await get("/api/health/ready");
  expect(ready.statusCode).toBe(200);
  expect(ready.json()).toEqual({ status: "ok", database: "up" });
});

it("fails readiness, not liveness, when the database is down", async () => {
  const ping = vi
    .spyOn(testApp.app.get(HealthRepository), "ping")
    .mockRejectedValue(new Error("connection refused at 10.0.0.1"));
  try {
    const ready = await get("/api/health/ready");
    expect(ready.statusCode).toBe(503);
    expect(ready.body).not.toContain("10.0.0.1");
    const live = await get("/api/health");
    expect(live.statusCode).toBe(200);
    expect(live.json()).toEqual({ status: "ok", database: "down" });
  } finally {
    ping.mockRestore();
  }
});
