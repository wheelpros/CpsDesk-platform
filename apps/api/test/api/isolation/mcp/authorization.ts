import { it, expect } from "vitest";
import { approvedCode, authorize } from "../../support/mcp/oauth/authorization";
import { signIn } from "../../support/test-app";
import { clientId, resource } from "../../support/mcp/oauth/issuer";
import { exchange } from "../../support/mcp/requests";
import { type McpFixture } from "../../support/mcp/fixture";

export function authorizationCases(fixture: McpFixture) {
  it("binds codes to PKCE and the callback", async () => {
    const { first, second, cookie } = fixture();
    const invalidParameters: Record<string, string>[] = [
      { code_verifier: "x".repeat(43) },
      { resource: "https://beta.cpsdesk.test/api/mcp" },
      { redirect_uri: "https://other.test" },
    ];
    for (const invalid of invalidParameters) {
      const code = await approvedCode(first.fetch, cookie);
      expect((await exchange(second.fetch, { ...code, ...invalid })).status).toBe(400);
    }
  });

  it("returns state and issuer but no code on denial", async () => {
    const { first, cookie } = fixture();
    expect(await authorize(first.fetch, cookie, "deny")).toMatchObject({
      error: "access_denied",
      code: "",
    });
  });

  it("will not direct a user to an unregistered callback", async () => {
    const { first } = fixture();
    const query = new URLSearchParams({
      client_id: clientId,
      redirect_uri: "https://unknown.test/callback",
      resource,
      scope: "whoami",
      response_type: "code",
    });
    const response = await first.fetch("/api/oauth/authorize?" + query);
    expect(response.status).toBe(400);
    expect(response.headers.has("location")).toBe(false);
  });

  it("requires the same browser session and a same-origin consent decision", async () => {
    const { first, cookie, portal } = fixture();
    const replacement = await signIn(portal.app, "demo");
    for (const mode of ["session", "origin"]) {
      await expect(
        authorize(async (url, init) => {
          if (init?.method !== "POST") return first.fetch(url, init);
          const headers = new Headers(init.headers);
          if (mode === "session")
            headers.set("cookie", headers.get("cookie")!.replace(cookie, replacement));
          else headers.delete("origin");
          return first.fetch(url, { ...init, headers });
        }, cookie),
      ).rejects.toThrow(/\(403\)/);
    }
  });
}
