import { pkceChallenge, type GoogleIdentity } from "@cpsdesk/google-identity";
import type { SignInEvent } from "../src/events.js";
import { hashPortalKey, newPortalKey } from "../src/portals/portal-key.js";
import { server } from "../src/server.js";
import type { Google } from "../src/sign-in.js";

export const HOST = "login.example";
export const keys = { alpha: newPortalKey(), beta: newPortalKey() };
export type PortalName = keyof typeof keys;

export const person = { subject: "1234", email: "person@example.com", emailVerified: true };

/**
 * Stands in for Google and keeps its three promises: a code works once, only
 * with the verifier behind its challenge, and carries the nonce it was asked for.
 */
export class FakeGoogle implements Google {
  private readonly codes = new Map<string, { challenge: string; identity: GoogleIdentity }>();

  authorizationUrl({ state, nonce, codeChallenge }: Parameters<Google["authorizationUrl"]>[0]) {
    const url = new URL("https://google.example/auth");
    url.search = new URLSearchParams({ state, nonce, challenge: codeChallenge }).toString();
    return url;
  }

  /** The person agrees on Google's page. */
  approve(url: URL): { state: string; code: string } {
    const code = `code-${this.codes.size}`;
    const { state, nonce, challenge } = Object.fromEntries(url.searchParams);
    this.codes.set(code, { challenge: challenge!, identity: { ...person, nonce } });
    return { state: state!, code };
  }

  async exchange(code: string, codeVerifier: string) {
    const issued = this.codes.get(code);
    this.codes.delete(code);
    if (!issued || issued.challenge !== pkceChallenge(codeVerifier)) throw new Error("refused");
    return issued.identity;
  }
}

export function startService() {
  const google = new FakeGoogle();
  const events: SignInEvent[] = [];
  const app = server({
    publicUrl: `https://${HOST}`,
    google,
    portals: (["alpha", "beta"] as const).map((id) => ({
      id,
      origin: `https://portal.${id}.example`,
      keyHash: hashPortalKey(keys[id]),
    })),
    report: (event) => events.push(event),
  });
  const get = (path: string, query: Record<string, string> = {}, host = HOST) =>
    app.inject({ url: path, query, headers: { host } });
  const redeem = (portal: string, code: string, codeVerifier: string, key?: string) =>
    app.inject({
      method: "POST",
      url: "/token",
      headers: { host: HOST, ...(key && { authorization: `Bearer ${key}` }) },
      payload: { portal, code, codeVerifier },
    });
  return { app, google, events, get, redeem };
}
