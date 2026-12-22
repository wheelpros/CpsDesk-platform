import { describe, expect, it } from "vitest";
import { safeRedirect } from "@cpsdesk/contracts";
import { isConsentRedirect } from "./consent-redirect";

describe("safeRedirect", () => {
  it.each(["/", "/clients", "/clients?page=2"])("keeps the in-app path %s", (path) => {
    expect(safeRedirect(path)).toBe(path);
  });

  it.each([
    "https://evil.example",
    "//evil.example",
    "/\\evil.example",
    "javascript:alert(1)",
    "",
    undefined,
    42,
  ])("sends %s home instead", (target) => {
    expect(safeRedirect(target)).toBe("/");
  });
});

describe("isConsentRedirect", () => {
  it("loads the consent document on the current agency", () => {
    expect(isConsentRedirect("/api/oauth/connect/AbC-_123")).toBe(true);
  });

  it.each([
    "/clients",
    "/api/oauth/connect/",
    "/api/oauth/connect/../other",
    "/api/oauth/connect/id?redirect=https://example.org",
    "/api/oauth/connect/id%2Fother",
    "//other.example/api/oauth/connect/id",
    "/api/auth/google/start",
  ])("does not reload the document for %s", (path) => {
    expect(isConsentRedirect(path)).toBe(false);
  });
});
