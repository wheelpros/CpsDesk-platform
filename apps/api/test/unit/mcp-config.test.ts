import { expect, it } from "vitest";
import { loadConfig } from "../../src/config";
import { newToken } from "../../src/core/auth/tokens";

const env = {
  DATABASE_URL: "postgresql://localhost/demo",
  BASE_DOMAIN: "cpsdesk.test",
  REDIS_URL: "redis://localhost",
};

it("keeps the pilot off without explicit opt-in", () => {
  expect(loadConfig(env).MCP_PILOT).toBeFalsy();
  expect(loadConfig({ ...env, MCP_PILOT: "false" }).MCP_PILOT).toBe(false);
  expect(() => loadConfig({ ...env, MCP_PILOT: "yes" })).toThrow();
});

it("requires shared storage and a runtime cookie secret when enabled", () => {
  const pilot = { ...env, MCP_PILOT: "true" };
  expect(() => loadConfig(pilot)).toThrow("MCP_COOKIE_SECRET");
  expect(() => loadConfig({ ...pilot, MCP_COOKIE_SECRET: "short" })).toThrow("MCP_COOKIE_SECRET");
  const enabled = { ...pilot, MCP_COOKIE_SECRET: newToken() };
  expect(() => loadConfig({ ...enabled, REDIS_URL: undefined })).toThrow("REDIS_URL");
  expect(loadConfig(enabled).MCP_PILOT).toBe(true);
});

it("keeps production allowlists separate from demo switching", () => {
  const config = { ...env, MCP_AGENCIES: "acme,beta" };
  expect(loadConfig(config).MCP_AGENCIES).toEqual(["acme", "beta"]);
  for (const MCP_AGENCIES of ["demo", "beta,demo", "*", "acme.test"])
    expect(() => loadConfig({ ...env, MCP_AGENCIES })).toThrow();
  expect(() => loadConfig({ ...config, DEMO_MODE: "true" })).toThrow();
});

it("requires explicit CIMD opt-in", () => {
  expect(loadConfig(env).MCP_OAUTH_CIMD).toBeFalsy();
  expect(loadConfig({ ...env, MCP_OAUTH_CIMD: "true" }).MCP_OAUTH_CIMD).toBe(true);
  expect(loadConfig({ ...env, MCP_OAUTH_CIMD: "false" }).MCP_OAUTH_CIMD).toBe(false);
  expect(() => loadConfig({ ...env, MCP_OAUTH_CIMD: "yes" })).toThrow();
});

it("requires explicit opt-in for core reads", () => {
  expect(loadConfig(env).MCP_CORE_READS).toBeFalsy();
  expect(loadConfig({ ...env, MCP_CORE_READS: "true" }).MCP_CORE_READS).toBe(true);
  expect(loadConfig({ ...env, MCP_CORE_READS: "false" }).MCP_CORE_READS).toBe(false);
  expect(() => loadConfig({ ...env, MCP_CORE_READS: "yes" })).toThrow();
});
