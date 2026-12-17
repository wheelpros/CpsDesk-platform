import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { AccessCatalog } from "../../../src/modules/oauth/access-catalog";

const catalog = new AccessCatalog();
beforeEach(() => {
  vi.spyOn(AccessCatalog.prototype, "released", "get").mockReturnValue([
    "clients:read",
    "projects:read",
  ]);
});
afterEach(() => {
  vi.restoreAllMocks();
});

it("releases identity alone until an area's tools ship", () => {
  vi.restoreAllMocks();
  expect(catalog.scope()).toBe("whoami");
  expect(catalog.requested("whoami clients:read")).toBeUndefined();
});

it("answers a request only when every scope is released and identity is included", () => {
  expect(catalog.requested("whoami")).toEqual([]);
  expect(catalog.requested("projects:read whoami clients:read")).toEqual([
    "clients:read",
    "projects:read",
  ]);
  for (const scope of [
    "clients:read",
    "whoami meetings:read",
    "whoami openid",
    "whoami whoami",
    "whoami clients:read clients:read",
    "whoami ",
    "",
    undefined,
  ])
    expect(catalog.requested(scope)).toBeUndefined();
});

it("drops a withdrawn area from a token and refuses scopes it never knew", () => {
  expect(catalog.carried("whoami clients:read meetings:read")).toEqual(["clients:read"]);
  for (const scope of ["clients:read", "whoami openid", "", undefined])
    expect(catalog.carried(scope)).toBeUndefined();
});
