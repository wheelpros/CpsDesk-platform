import { afterEach, describe, expect, it, vi } from "vitest";
import { GoogleClient } from "../src";

const client = new GoogleClient({
  clientId: "client-123",
  clientSecret: "a-secret",
  redirectUri: "https://login.example/callback",
});

afterEach(() => vi.unstubAllGlobals());

const answer = (body: unknown, status = 200) => {
  const fetch = vi.fn(async (_url: string, _init: RequestInit) => Response.json(body, { status }));
  vi.stubGlobal("fetch", fetch);
  return fetch;
};

describe("GoogleClient", () => {
  it("asks for basic sign-in details only, with PKCE", () => {
    const url = client.authorizationUrl({ state: "s", nonce: "n", codeChallenge: "c" });
    expect(url.origin).toBe("https://accounts.google.com");
    expect(Object.fromEntries(url.searchParams)).toMatchObject({
      client_id: "client-123",
      redirect_uri: "https://login.example/callback",
      scope: "openid email profile",
      state: "s",
      nonce: "n",
      code_challenge: "c",
      code_challenge_method: "S256",
    });
  });

  it("exchanges the code with the verifier and reads who signed in", async () => {
    const claims = {
      iss: "https://accounts.google.com",
      aud: "client-123",
      exp: Date.now() / 1000 + 60,
      sub: "1234",
      email: "person@example.com",
      email_verified: true,
      nonce: "n",
    };
    const idToken = `h.${Buffer.from(JSON.stringify(claims)).toString("base64url")}.s`;
    const fetch = answer({ id_token: idToken });

    expect(await client.exchange("the-code", "the-verifier")).toMatchObject({ subject: "1234" });
    const sent = fetch.mock.calls[0]![1].body as URLSearchParams;
    expect(sent.get("code")).toBe("the-code");
    expect(sent.get("code_verifier")).toBe("the-verifier");
  });

  it.each([
    ["Google refuses the code", { error: "invalid_grant" }, 400],
    ["there is no ID token", {}, 200],
  ])("fails when %s", async (_, body, status) => {
    answer(body, status);
    await expect(client.exchange("code", "verifier")).rejects.toThrow();
  });
});
