import {
  ADMIN_SCOPES,
  CORE_SCOPES,
  IMAGE_SCOPES,
  READ_SCOPES,
  SHARED_SCOPES,
  FORM_DELETION_SCOPES,
  PAGE_SCOPES,
  TEAM_FORM_SCOPES,
} from "@cpsdesk/contracts";
import { AccessCatalog } from "../../src/modules/oauth/access-catalog";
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

it("requires both switches to offer staff reads", () => {
  expect(loadConfig(env).MCP_STAFF_READS).toBeFalsy();
  expect(() => loadConfig({ ...env, MCP_STAFF_READS: "yes" })).toThrow();
  const catalog = (core: boolean, staff: boolean) =>
    new AccessCatalog(
      loadConfig({ ...env, MCP_CORE_READS: String(core), MCP_STAFF_READS: String(staff) }),
    );
  expect(catalog(false, true).released).toEqual([]);
  expect(catalog(true, false).released).toEqual(CORE_SCOPES);
  expect(catalog(true, true).released).toEqual(READ_SCOPES);
  expect(catalog(true, false).carried("whoami projects:read messages:read")).toEqual([
    "projects:read",
  ]);
});

it("requires core reads and explicit opt-in to release changes independently of staff reads", () => {
  expect(loadConfig(env).MCP_CONFIRMED_CHANGES).toBeFalsy();
  expect(() => loadConfig({ ...env, MCP_CONFIRMED_CHANGES: "yes" })).toThrow();
  const catalog = (core: boolean) =>
    new AccessCatalog(
      loadConfig({ ...env, MCP_CORE_READS: String(core), MCP_CONFIRMED_CHANGES: "true" }),
    );
  expect(catalog(false).released).toEqual([]);
  expect(catalog(true).released).toContain("forms:write");
  expect(catalog(true).released).not.toContain("forms:read");
  expect(
    new AccessCatalog(
      loadConfig({ ...env, MCP_CORE_READS: "true", MCP_STAFF_READS: "true" }),
    ).carried("whoami clients:read client_notes:write"),
  ).toEqual(["clients:read"]);
});

it("withdraws image access without breaking existing draft grants when the switch is off", () => {
  expect(loadConfig(env).MCP_IMAGE_LINKS).toBeFalsy();
  expect(() => loadConfig({ ...env, MCP_IMAGE_LINKS: "yes" })).toThrow();
  const flags = { ...env, MCP_CORE_READS: "true", MCP_CONFIRMED_CHANGES: "true" };
  const enabled = { ...flags, MCP_IMAGE_LINKS: "true" };
  const scope = ["whoami", "content:write", ...IMAGE_SCOPES].join(" ");
  const catalog = new AccessCatalog(loadConfig(enabled));
  expect(catalog.requested(scope)).toEqual(["content:write", ...IMAGE_SCOPES]);
  const disabled = new AccessCatalog(loadConfig(flags));
  expect(disabled.requested(scope)).toBeUndefined();
  expect(disabled.carried(scope)).toEqual(["content:write"]);
  for (const missing of ["MCP_CORE_READS", "MCP_CONFIRMED_CHANGES"]) {
    expect(new AccessCatalog(loadConfig({ ...enabled, [missing]: "false" })).imagesEnabled).toBe(
      false,
    );
  }
});

it("requires both confirmation and shared changes before offering any shared area", () => {
  expect(loadConfig(env).MCP_SHARED_CHANGES).toBeFalsy();
  expect(() => loadConfig({ ...env, MCP_SHARED_CHANGES: "yes" })).toThrow();
  for (const confirmed of [true, false])
    for (const shared of [true, false]) {
      const catalog = new AccessCatalog(
        loadConfig({
          ...env,
          MCP_CORE_READS: "true",
          MCP_CONFIRMED_CHANGES: String(confirmed),
          MCP_SHARED_CHANGES: String(shared),
        }),
      );
      for (const scope of SHARED_SCOPES)
        expect(catalog.released.includes(scope)).toBe(confirmed && shared);
    }
});

it("releases client accounts only on top of shared changes and an explicit opt-in", () => {
  const shared = {
    ...env,
    MCP_CORE_READS: "true",
    MCP_CONFIRMED_CHANGES: "true",
    MCP_SHARED_CHANGES: "true",
  };
  const on = { ...shared, MCP_CLIENT_ACCOUNTS: "true" };
  expect(new AccessCatalog(loadConfig(shared)).clientsEnabled).toBe(false);
  expect(new AccessCatalog(loadConfig(on)).clientsEnabled).toBe(true);
  for (const flag of [
    "MCP_CORE_READS",
    "MCP_CONFIRMED_CHANGES",
    "MCP_SHARED_CHANGES",
    "MCP_CLIENT_ACCOUNTS",
  ]) {
    const catalog = new AccessCatalog(loadConfig({ ...on, [flag]: "false" }));
    expect(catalog.clientsEnabled).toBe(false);
    expect(catalog.released).not.toContain("my_projects:read");
  }
});

it("requires every prerequisite before offering administrative writes and preserves older areas on withdrawal", () => {
  expect(loadConfig(env).MCP_ADMIN_CHANGES).toBeFalsy();
  expect(() => loadConfig({ ...env, MCP_ADMIN_CHANGES: "on" })).toThrow();
  const flags = {
    MCP_CORE_READS: "true",
    MCP_CONFIRMED_CHANGES: "true",
    MCP_SHARED_CHANGES: "true",
    MCP_ADMIN_CHANGES: "true",
  };
  const scope = ["whoami", "phases:write", ...ADMIN_SCOPES].join(" ");
  const all = new AccessCatalog(loadConfig({ ...env, ...flags }));
  expect(all.requested(scope)).toEqual(["phases:write", ...ADMIN_SCOPES]);
  for (const flag of Object.keys(flags)) {
    const catalog = new AccessCatalog(loadConfig({ ...env, ...flags, [flag]: "false" }));
    expect(catalog.requested(scope)).toBeUndefined();
    expect(catalog.carried(scope)).toEqual(flag === "MCP_ADMIN_CHANGES" ? ["phases:write"] : []);
  }
});

it.each([
  ["MCP_TEAM_FORMS", TEAM_FORM_SCOPES],
  ["MCP_FORM_DELETION", FORM_DELETION_SCOPES],
  ["MCP_PAGE_TOOLS", PAGE_SCOPES],
] as const)("requires every prerequisite before offering %s", (name, scopes) => {
  expect(loadConfig(env)[name]).toBeFalsy();
  expect(() => loadConfig({ ...env, [name]: "on" })).toThrow();
  const flags = {
    MCP_CORE_READS: "true",
    MCP_STAFF_READS: "true",
    MCP_CONFIRMED_CHANGES: "true",
    MCP_SHARED_CHANGES: "true",
    [name]: "true",
  };
  const scope = ["whoami", ...scopes].join(" ");
  const all = new AccessCatalog(loadConfig({ ...env, ...flags }));
  expect(all.requested(scope)).toEqual([...scopes]);
  for (const flag of Object.keys(flags)) {
    const catalog = new AccessCatalog(loadConfig({ ...env, ...flags, [flag]: "false" }));
    expect(catalog.requested(scope)).toBeUndefined();
    expect(catalog.carried(scope)).toEqual([]);
  }
});
